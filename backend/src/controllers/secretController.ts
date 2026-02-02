import type { Response } from 'express';
import type { AuthRequest } from '../middleware/authMiddleware';
import prisma from '../utils/prisma';
import { encrypt, decrypt, generateHMAC } from '../utils/crypto';
import { Role, Environment } from '@prisma/client';
import { verify } from 'otplib';

const checkProjectAccess = async (projectId: string, userId: string): Promise<boolean> => {
  const membership = await prisma.projectMember.findFirst({
    where: { projectId, userId }
  });
  return !!membership;
};

export const createSecret = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { keyName, value, projectId, environment } = req.body;
    const userId = req.user?.userId;

    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    if (!keyName || !value || !projectId) {
      res.status(400).json({ error: 'Missing required fields' });
      return;
    }

    // RBAC: Check project access
    if (!(await checkProjectAccess(String(projectId), userId))) {
      res.status(403).json({ error: 'You do not have access to this project' });
      return;
    }

    const { iv, content: ciphertext } = encrypt(String(value));
    const integrityHash = generateHMAC(String(value));

    const secret = await prisma.secret.create({
      data: {
        keyName: String(keyName),
        ciphertext,
        iv,
        integrityHash,
        projectId: String(projectId),
        environment: (environment as Environment) || Environment.DEV,
      },
    });

    await prisma.auditLog.create({
      data: {
        action: 'CREATE_SECRET',
        details: `Created secret: ${secret.keyName} in ${secret.environment}`,
        userId: String(userId),
        secretId: secret.id,
      },
    });

    res.status(201).json({ message: 'Secret created successfully', secretId: secret.id });
  } catch (error) {
    console.error('Create Secret error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getSecrets = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const projectId = req.query.projectId;
    const userId = req.user?.userId;
    const userRole = req.user?.role as Role;

    if (!userId || !userRole) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    if (!projectId) {
      res.status(400).json({ error: 'Project ID is required' });
      return;
    }

    // RBAC: Check project access
    if (!(await checkProjectAccess(String(projectId), userId))) {
      res.status(403).json({ error: 'You do not have access to this project' });
      return;
    }

    let whereClause: any = { projectId: String(projectId) };

    // RBAC: Filter secrets based on user role
    // JUNIOR_DEV can only see DEV environment secrets
    // SENIOR_DEV and ADMIN can see all environments (DEV and PROD)
    if (userRole === Role.JUNIOR_DEV) {
      whereClause.environment = Environment.DEV;
    }
    // SENIOR_DEV and ADMIN see all environments - no filter needed

    const secrets = await prisma.secret.findMany({ where: whereClause });

    const maskedSecrets = secrets.map(secret => ({
      id: secret.id,
      keyName: secret.keyName,
      environment: secret.environment,
      updatedAt: secret.updatedAt,
    }));

    res.json({ secrets: maskedSecrets });
  } catch (error) {
    console.error('Get Secrets error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const revealSecret = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id;
    const { mfaToken } = req.body;
    const userId = req.user?.userId;
    const userRole = req.user?.role as Role;

    if (!userId || !id) {
      res.status(401).json({ error: 'Unauthorized or missing ID' });
      return;
    }

    if (!mfaToken) {
      res.status(400).json({ error: 'MFA token is required' });
      return;
    }

    const secret = await prisma.secret.findUnique({ where: { id: String(id) } });
    if (!secret) {
      res.status(404).json({ error: 'Secret not found' });
      return;
    }

    // RBAC: Check project access
    if (!(await checkProjectAccess(secret.projectId, userId))) {
      res.status(403).json({ error: 'You do not have access to this project' });
      return;
    }

    // JUNIOR_DEV can only reveal DEV environment secrets
    if (userRole === Role.JUNIOR_DEV && secret.environment !== Environment.DEV) {
      res.status(403).json({ error: 'Junior developers can only access DEV environment secrets' });
      return;
    }

    // 1. Verify MFA
    const user = await prisma.user.findUnique({ where: { id: String(userId) } });
    if (!user || !user.mfaSecret) {
      res.status(400).json({ error: 'MFA not setup' });
      return;
    }

    const isMfaValid = await verify({
      token: String(mfaToken),
      secret: String(user.mfaSecret)
    });

    if (!isMfaValid) {
      res.status(403).json({ error: 'Invalid MFA token' });
      return;
    }

    const decryptedValue = decrypt({ iv: secret.iv, content: secret.ciphertext });
    const calculatedHash = generateHMAC(decryptedValue);

    if (calculatedHash !== secret.integrityHash) {
      throw new Error('DATA INTEGRITY COMPROMISED');
    }

    await prisma.auditLog.create({
      data: {
        action: 'REVEAL_SECRET',
        details: `Revealed secret value: ${secret.keyName}`,
        userId: String(userId),
        secretId: secret.id,
      },
    });

    res.json({ value: decryptedValue });

  } catch (error: any) {
    if (error.message === 'DATA INTEGRITY COMPROMISED') {
      res.status(500).json({ error: 'CRITICAL: DATA INTEGRITY COMPROMISED' });
      return;
    }
    console.error('Reveal Secret error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
