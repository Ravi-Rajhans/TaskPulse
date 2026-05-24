import { Router } from 'express';
import {
  createProject,
  getProjects,
  getProjectById,
  updateProject,
  deleteProject,
  addProjectMember,
  updateProjectMemberRole,
  removeProjectMember,
} from '../controllers/project.controller';
import { protect, checkProjectAccess } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import {
  createProjectSchema,
  addMemberSchema,
  updateMemberRoleSchema,
} from '../validations/project.validation';

const router = Router();

// Protect all project routes
router.use(protect);

router.post('/', validate(createProjectSchema), createProject);
router.get('/', getProjects);
router.get('/:id', getProjectById);

// Owner/Admin project management
router.put('/:id', checkProjectAccess(['ADMIN']), validate(createProjectSchema), updateProject);
router.delete('/:id', checkProjectAccess(['ADMIN']), deleteProject);

// Project member management
router.post('/:id/members', checkProjectAccess(['ADMIN']), validate(addMemberSchema), addProjectMember);
router.put('/:id/members/:userId', checkProjectAccess(['ADMIN']), validate(updateMemberRoleSchema), updateProjectMemberRole);
router.delete('/:id/members/:userId', checkProjectAccess(['ADMIN']), removeProjectMember);

export default router;
