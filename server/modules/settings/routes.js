import { Router } from 'express';
import * as c from './controller.js';
import * as v from './validation.js';
import { allow } from '../../middleware/permission.js';
import { validate } from '../../middleware/validate.js';
import { crudRoutes } from '../../utils/crud.js';

const router = Router();
const write = allow('settings:write');

router.get('/', c.getAll); // every signed-in user needs currency and restaurant name
router.put('/restaurant', write, validate(v.restaurantInput), c.saveRestaurant);
router.put('/config', write, validate(v.configInput), c.saveConfig);
router.post('/images', allow('settings:write', 'menu:write'), validate(v.upload), c.upload);
router.get('/activity', write, c.activity);
router.get('/notifications', c.notifications); // filtered by role inside
router.post('/notifications/read', c.readNotifications);
crudRoutes(router, '/branches', c.branches, { read: write, write, create: validate(v.branchInput), update: validate(v.branchInput.partial()) });

export default router;
