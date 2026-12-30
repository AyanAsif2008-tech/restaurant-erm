import * as service from './service.js';
import { createController } from '../../utils/crud.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { logActivity } from '../../utils/activity.js';
import { PERMISSIONS } from '../../utils/permissions.js';

export const users = createController(service.users, 'user');
export const roles = asyncHandler(async (req, res) => res.json({ roles: await service.listRoles(), permissions: PERMISSIONS }));
export const setPermissions = asyncHandler(async (req, res) => {
  const role = await service.setRolePermissions(req.params.id, req.body.permissions);
  await logActivity(req.user, 'permissions', 'role', role._id);
  res.json(role);
});
