import { z } from 'zod';

export const createProjectSchema = z.object({
  body: z.object({
    name: z.string({
      required_error: 'Project name is required',
    }).min(2, 'Project name must be at least 2 characters').max(100, 'Project name too long'),
    description: z.string().optional().nullable(),
  }),
});

export const addMemberSchema = z.object({
  body: z.object({
    email: z.string({
      required_error: 'Member email is required',
    }).email('Invalid email address'),
    role: z.enum(['ADMIN', 'MEMBER']).optional().default('MEMBER'),
  }),
});

export const updateMemberRoleSchema = z.object({
  body: z.object({
    role: z.enum(['ADMIN', 'MEMBER'], {
      required_error: 'Role is required and must be ADMIN or MEMBER',
    }),
  }),
});
