import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { ApiError, handleError } from '../utils/errors';
import prisma from '../config/prisma';
import { AuthRequest } from '../types';

const JWT_SECRET = process.env.JWT_SECRET || 'super-secret-key-12345';

export const protect = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    let token = '';

    if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      throw new ApiError(401, 'Not authorized, no token provided');
    }

    // Verify token
    const decoded = jwt.verify(token, JWT_SECRET) as { id: string };

    // Fetch user
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, email: true, name: true, role: true },
    });

    if (!user) {
      throw new ApiError(401, 'User not found or disabled');
    }

    req.user = user;
    next();
  } catch (error: any) {
    if (error.name === 'JsonWebTokenError') {
      res.status(401).json({ status: 'error', statusCode: 401, message: 'Invalid token' });
      return;
    }
    if (error.name === 'TokenExpiredError') {
      res.status(401).json({ status: 'error', statusCode: 401, message: 'Token expired' });
      return;
    }
    next(error);
  }
};

// Check global role (e.g. system administrator)
export const restrictTo = (...roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      next(new ApiError(403, 'You do not have permission to perform this action'));
      return;
    }
    next();
  };
};

// Helper middleware to check membership and role on a project
export const checkProjectAccess = (roles: ('ADMIN' | 'MEMBER')[]) => {
  return async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = req.user?.id;
      if (!userId) {
        throw new ApiError(401, 'Authentication required');
      }

      // Try to extract projectId from params, body, or query
      const projectId = req.params.projectId || req.body.projectId || req.query.projectId || req.params.id;

      if (!projectId || typeof projectId !== 'string') {
        throw new ApiError(400, 'Project ID is required for access check');
      }

      // Check if project exists
      const project = await prisma.project.findUnique({
        where: { id: projectId },
        select: { ownerId: true },
      });

      if (!project) {
        throw new ApiError(404, 'Project not found');
      }

      // If user is project owner, they have full access (equivalent to ADMIN)
      if (project.ownerId === userId) {
        next();
        return;
      }

      // Check if user is a member with appropriate role
      const membership = await prisma.projectMember.findUnique({
        where: {
          projectId_userId: {
            projectId,
            userId,
          },
        },
      });

      if (!membership) {
        throw new ApiError(403, 'Access denied: You are not a member of this project');
      }

      if (!roles.includes(membership.role as any)) {
        throw new ApiError(403, `Access denied: Requires project role: ${roles.join(' or ')}`);
      }

      next();
    } catch (error) {
      next(error);
    }
  };
};
