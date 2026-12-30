import { Router } from 'express';
import * as c from './controller.js';
import * as v from './validation.js';
import { allow } from '../../middleware/permission.js';
import { validate } from '../../middleware/validate.js';
import { crudRoutes } from '../../utils/crud.js';

const router = Router();
const read = allow('suppliers:read');
const write = allow('suppliers:write');

router.get('/purchases', read, c.purchases);
router.get('/payments', read, c.payments);
router.post('/purchases', write, validate(v.purchase), c.create);
router.post('/purchases/:id/receive', write, validate(v.receive), c.receive);
router.post('/purchases/:id/cancel', write, c.cancel);
router.post('/purchases/:id/pay', allow('suppliers:pay'), validate(v.payment), c.pay);
crudRoutes(router, '/profiles', c.suppliers, { read, write, create: validate(v.supplier), update: validate(v.supplier.partial()) });
export default router;
