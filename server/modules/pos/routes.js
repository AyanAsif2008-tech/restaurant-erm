import { Router } from 'express';
import * as c from './controller.js';
import * as v from './validation.js';
import { allow } from '../../middleware/permission.js';
import { validate } from '../../middleware/validate.js';

const router = Router();
router.post('/orders', allow('pos:write'), validate(v.order), c.createOrder);
router.post('/orders/:id/items', allow('pos:write'), validate(v.moreItems), c.addItems);
export default router;
