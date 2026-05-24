import { Response, NextFunction } from 'express';
import { AuthRequest } from '../types';
import prisma from '../config/prisma';
import { ApiError } from '../utils/errors';

export const createTask = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { title, description, status, priority, dueDate, projectId, assigneeId } = req.body;
    const creatorId = req.user?.id;

    if (!creatorId) {
      throw new ApiError(401, 'Unauthorized');
    }

    // Verify project exists
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      include: {
        members: true,
      },
    });

    if (!project) {
      throw new ApiError(404, 'Project not found');
    }

    // Verify creator is member or owner
    const isMember = project.members.some((m) => m.userId === creatorId) || project.ownerId === creatorId;
    if (!isMember) {
      throw new ApiError(403, 'Access denied: You are not a member of this project');
    }

    // Verify assignee is member of the project
    if (assigneeId) {
      const isAssigneeMember = project.members.some((m) => m.userId === assigneeId) || project.ownerId === assigneeId;
      if (!isAssigneeMember) {
        throw new ApiError(400, 'Assignee must be a member of the project');
      }
    }

    const task = await prisma.task.create({
      data: {
        title,
        description,
        status: status || 'TODO',
        priority: priority || 'MEDIUM',
        dueDate: dueDate ? new Date(dueDate) : null,
        projectId,
        assigneeId: assigneeId || null,
        creatorId,
      },
      include: {
        assignee: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    res.status(201).json({
      status: 'success',
      data: {
        task,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getProjectTasks = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { projectId } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      throw new ApiError(401, 'Unauthorized');
    }

    // Verify project and access
    const project = await prisma.project.findUnique({
      where: { id: projectId },
      select: { ownerId: true, members: { select: { userId: true } } },
    });

    if (!project) {
      throw new ApiError(404, 'Project not found');
    }

    const isMember = project.members.some((m) => m.userId === userId) || project.ownerId === userId;
    if (!isMember) {
      throw new ApiError(403, 'Access denied: You are not a member of this project');
    }

    const tasks = await prisma.task.findMany({
      where: { projectId },
      include: {
        assignee: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    res.status(200).json({
      status: 'success',
      data: {
        tasks,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getTaskById = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      throw new ApiError(401, 'Unauthorized');
    }

    const task = await prisma.task.findUnique({
      where: { id },
      include: {
        project: {
          select: {
            ownerId: true,
            members: { select: { userId: true } },
          },
        },
        assignee: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    if (!task) {
      throw new ApiError(404, 'Task not found');
    }

    // Verify user has project access
    const isMember = task.project.members.some((m) => m.userId === userId) || task.project.ownerId === userId;
    if (!isMember) {
      throw new ApiError(403, 'Access denied: You are not a member of this project');
    }

    res.status(200).json({
      status: 'success',
      data: {
        task,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateTask = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const { title, description, status, priority, dueDate, assigneeId } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      throw new ApiError(401, 'Unauthorized');
    }

    // Fetch existing task
    const task = await prisma.task.findUnique({
      where: { id },
      include: {
        project: {
          include: {
            members: true,
          },
        },
      },
    });

    if (!task) {
      throw new ApiError(404, 'Task not found');
    }

    // Verify project access
    const isMember = task.project.members.some((m) => m.userId === userId) || task.project.ownerId === userId;
    if (!isMember) {
      throw new ApiError(403, 'Access denied: You are not a member of this project');
    }

    // Check project-specific role (only Admin or task creator/assignee can update tasks, or any member? Let's allow any member to update task status/details, but only Admins/Creator to assign or delete)
    // Actually, task status tracking is for everyone. Let's allow any project member to update, but validate assignee if provided.
    if (assigneeId) {
      const isAssigneeMember = task.project.members.some((m) => m.userId === assigneeId) || task.project.ownerId === assigneeId;
      if (!isAssigneeMember) {
        throw new ApiError(400, 'Assignee must be a member of the project');
      }
    }

    const updatedTask = await prisma.task.update({
      where: { id },
      data: {
        title: title !== undefined ? title : undefined,
        description: description !== undefined ? description : undefined,
        status: status !== undefined ? status : undefined,
        priority: priority !== undefined ? priority : undefined,
        dueDate: dueDate !== undefined ? (dueDate ? new Date(dueDate) : null) : undefined,
        assigneeId: assigneeId !== undefined ? (assigneeId || null) : undefined,
      },
      include: {
        assignee: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        creator: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    res.status(200).json({
      status: 'success',
      data: {
        task: updatedTask,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteTask = async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      throw new ApiError(401, 'Unauthorized');
    }

    const task = await prisma.task.findUnique({
      where: { id },
      include: {
        project: {
          include: {
            members: true,
          },
        },
      },
    });

    if (!task) {
      throw new ApiError(404, 'Task not found');
    }

    // To delete a task, user must be:
    // 1. The project owner
    // 2. A project ADMIN member
    // 3. The task creator
    const isOwner = task.project.ownerId === userId;
    const isCreator = task.creatorId === userId;
    const userMember = task.project.members.find((m) => m.userId === userId);
    const isProjectAdmin = userMember?.role === 'ADMIN';

    if (!isOwner && !isCreator && !isProjectAdmin) {
      throw new ApiError(403, 'Access denied: Only project admins or the task creator can delete this task');
    }

    await prisma.task.delete({
      where: { id },
    });

    res.status(200).json({
      status: 'success',
      message: 'Task deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};
