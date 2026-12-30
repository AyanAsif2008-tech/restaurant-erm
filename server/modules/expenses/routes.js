import { Router } from 'express';
import * as c from './controller.js';
import * as v from './validation.js';
import { allow } from '../../middleware/permission.js';
import { validate } from '../../middleware/validate.js';

const router = Router();
router.get('/', allow('finance:read'), c.list);
router.get('/cashbook', allow('finance:read'), c.cashBook);
router.post('/', allow('finance:write'), validate(v.expense), c.create);
router.put('/:id', allow('finance:write'), validate(v.expense), c.update);
router.delete('/:id', allow('finance:write'), c.remove);
export default router;
