import type { Response } from 'express';
import type { AuthRequest } from '../middleware/authMiddleware';
import prisma from '../utils/prisma';
import { Role } from '@prisma/client';

export const getAllLogs = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.userId;
    const userRole = req.user?.role;

    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    if (userRole !== Role.ADMIN) {
      res.status(403).json({ error: 'Only admins can view audit logs' });
      return;
    }

    // Get all projects that this admin owns or is a member of
    const userProjects = await prisma.project.findMany({
      where: {
        OR: [
          { ownerId: userId },
          { members: { some: { userId: userId } } }
        ]
      },
      select: { id: true }
    });

    const projectIds = userProjects.map(p => p.id);

    // Get audit logs only for secrets in those projects
    const logs = await prisma.auditLog.findMany({
      where: {
        secret: {
          projectId: { in: projectIds }
        }
      },
      include: {
        user: { select: { email: true, role: true } },
        secret: { 
          select: { 
            keyName: true,
            project: { select: { name: true } }
          } 
        }
      },
      orderBy: { timestamp: 'desc' },
      take: 100
    });

    res.json(logs);
  } catch (error) {
    console.error('Fetch logs error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
