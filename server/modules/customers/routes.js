import { Router } from 'express';
import * as c from './controller.js';
import * as v from './validation.js';
import { allow } from '../../middleware/permission.js';
import { validate } from '../../middleware/validate.js';
import { crudRoutes } from '../../utils/crud.js';

const router = Router();
const read = allow('customers:read');
const write = allow('customers:write');

router.get('/:id/history', read, c.history);
router.post('/:id/feedback', write, validate(v.feedback), c.feedback);
router.post('/:id/points', allow('settings:write'), validate(v.points), c.points);
crudRoutes(router, '/', c.customers, { read, write, create: validate(v.customer), update: validate(v.customer.partial()) });

export default router;
