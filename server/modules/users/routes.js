import { Router } from 'express';
import * as c from './controller.js';
import * as v from './validation.js';
import { allow } from '../../middleware/permission.js';
import { validate } from '../../middleware/validate.js';
import { crudRoutes } from '../../utils/crud.js';

const router = Router();
const manage = allow('users:manage');

router.get('/roles', manage, c.roles);
router.put('/roles/:id', manage, validate(v.rolePermissions), c.setPermissions);
crudRoutes(router, '/accounts', c.users, { read: manage, write: manage, create: validate(v.createUser), update: validate(v.updateUser) });

export default router;
