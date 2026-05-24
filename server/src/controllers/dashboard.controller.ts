import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import prisma from '../config/prisma';
import { ApiError } from '../utils/errors';

export const getDashboardData = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      throw new ApiError(401, 'Unauthorized');
    }

    const now = new Date();

    // 1. Get projects count
    const projectsCount = await prisma.project.count({
      where: {
        OR: [
          { ownerId: userId },
          {
            members: {
              some: {
                userId,
              },
            },
          },
        ],
      },
    });

    // 2. Fetch all tasks assigned to this user
    const assignedTasks = await prisma.task.findMany({
      where: {
        assigneeId: userId,
      },
      include: {
        project: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        updatedAt: 'desc',
      },
    });

    // 3. Compute stats from assigned tasks
    const totalTasks = assignedTasks.length;
    
    const statusCounts = {
      TODO: 0,
      IN_PROGRESS: 0,
      REVIEW: 0,
      DONE: 0,
    };

    const priorityCounts = {
      LOW: 0,
      MEDIUM: 0,
      HIGH: 0,
    };

    const overdueTasks: typeof assignedTasks = [];

    assignedTasks.forEach((task) => {
      // Status
      if (task.status in statusCounts) {
        statusCounts[task.status as keyof typeof statusCounts]++;
      }
      // Priority
      if (task.priority in priorityCounts) {
        priorityCounts[task.priority as keyof typeof priorityCounts]++;
      }
      // Overdue: status is NOT DONE and due date exists and is in the past
      if (task.status !== 'DONE' && task.dueDate && new Date(task.dueDate) < now) {
        overdueTasks.push(task);
      }
    });

    // 4. Fetch recent tasks in all projects user is a member of (to show team activity)
    const recentTeamTasks = await prisma.task.findMany({
      where: {
        project: {
          OR: [
            { ownerId: userId },
            {
              members: {
                some: {
                  userId,
                },
              },
            },
          ],
        },
      },
      include: {
        project: {
          select: {
            id: true,
            name: true,
          },
        },
        assignee: {
          select: {
            id: true,
            name: true,
          },
        },
      },
      orderBy: {
        updatedAt: 'desc',
      },
      take: 5,
    });

    res.status(200).json({
      status: 'success',
      data: {
        projectsCount,
        totalTasks,
        statusCounts,
        priorityCounts,
        overdueTasks,
        recentTeamTasks,
      },
    });
  } catch (error) {
    next(error);
  }
};
