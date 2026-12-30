import { Router } from 'express';
import * as c from './controller.js';
import * as v from './validation.js';
import { allow } from '../../middleware/permission.js';
import { validate } from '../../middleware/validate.js';

const router = Router();
router.get('/', allow('orders:read'), c.list);
router.get('/:id', allow('orders:read'), c.get);
router.post('/:id/payments', allow('payments:write'), validate(v.payment), c.pay);
router.post('/:id/cancel', allow('orders:write', 'orders:refund'), validate(v.cancel), c.cancel);
export default router;
