import type { Response } from 'express';
import type { AuthRequest } from '../middleware/authMiddleware';
import prisma from '../utils/prisma';
import { Role } from '@prisma/client';

export const createProject = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, description } = req.body;
    const userId = req.user?.userId;
    const userRole = req.user?.role;

    if (!userId) {
       res.status(401).json({ error: 'Unauthorized' });
       return;
    }

    // STRICT REQUIREMENT: Only Admins can create projects
    if (userRole !== Role.ADMIN) {
      res.status(403).json({ error: 'Only Administrators can create projects.' });
      return;
    }

    const project = await prisma.project.create({
      data: {
        name: String(name),
        description: description ? String(description) : null,
        ownerId: String(userId),
        // Automatically make the owner a member
        members: {
          create: { userId: String(userId) }
        }
      },
    });

    res.status(201).json(project);
  } catch (error) {
    console.error('Create Project error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getProjects = async (req: AuthRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
             res.status(401).json({ error: 'Unauthorized' });
             return;
        }

        // Fetch projects where user is owner OR a member
        const projects = await prisma.project.findMany({
            where: {
                OR: [
                    { ownerId: String(userId) },
                    { members: { some: { userId: String(userId) } } }
                ]
            }
        });
        res.json(projects);
    } catch (error) {
        console.error('Get Projects error:', error);
        res.status(500).json({ error: 'Internal server error' });
    }
};

export const addMember = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { projectId } = req.params;
    const { email } = req.body;
    const userId = req.user?.userId;
    const userRole = req.user?.role;

    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    if (!email) {
      res.status(400).json({ error: 'Email is required' });
      return;
    }

    if (!projectId) {
      res.status(400).json({ error: 'Project ID is required' });
      return;
    }

    // STRICT REQUIREMENT: Only Admins can add members
    if (userRole !== Role.ADMIN) {
      res.status(403).json({ error: 'Only Administrators can manage project members.' });
      return;
    }

    // Check if project exists
    const project = await prisma.project.findUnique({ where: { id: String(projectId) } });
    if (!project) {
      res.status(404).json({ error: 'Project not found' });
      return;
    }

    // Find the user to add by email
    const userToAdd = await prisma.user.findUnique({ where: { email: String(email) } });
    if (!userToAdd) {
      res.status(404).json({ error: 'User with this email not found. They need to sign up first.' });
      return;
    }

    // Check if user is already a member
    const existingMember = await prisma.projectMember.findUnique({
      where: {
        projectId_userId: {
          projectId: String(projectId),
          userId: userToAdd.id
        }
      }
    });

    if (existingMember) {
      res.status(400).json({ error: 'User is already a member of this project' });
      return;
    }

    // Add member to project
    await prisma.projectMember.create({
      data: {
        projectId: String(projectId),
        userId: userToAdd.id
      }
    });

    res.json({ message: `${userToAdd.email} has been added to the project successfully` });
  } catch (error) {
    console.error('Add member error:', error);
    res.status(500).json({ error: 'Failed to add member. Please try again.' });
  }
};
