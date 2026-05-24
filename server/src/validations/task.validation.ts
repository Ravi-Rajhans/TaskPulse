import { z } from 'zod';

export const createTaskSchema = z.object({
  body: z.object({
    title: z.string({
      required_error: 'Task title is required',
    }).min(1, 'Task title cannot be empty'),
    description: z.string().optional().nullable(),
    status: z.enum(['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE']).optional().default('TODO'),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional().default('MEDIUM'),
    dueDate: z.string().datetime({ message: 'Invalid ISO date string' }).optional().nullable(),
    projectId: z.string({
      required_error: 'Project ID is required',
    }).uuid('Invalid Project ID'),
    assigneeId: z.string().uuid('Invalid Assignee User ID').optional().nullable(),
  }),
});

export const updateTaskSchema = z.object({
  body: z.object({
    title: z.string().min(1, 'Task title cannot be empty').optional(),
    description: z.string().optional().nullable(),
    status: z.enum(['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE']).optional(),
    priority: z.enum(['LOW', 'MEDIUM', 'HIGH']).optional(),
    dueDate: z.string().datetime({ message: 'Invalid ISO date string' }).optional().nullable(),
    assigneeId: z.string().uuid('Invalid Assignee User ID').optional().nullable(),
  }),
});
