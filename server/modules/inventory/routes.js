import { Router } from 'express';
import * as c from './controller.js';
import * as v from './validation.js';
import { allow } from '../../middleware/permission.js';
import { validate } from '../../middleware/validate.js';
import { crudRoutes } from '../../utils/crud.js';

const router = Router();
const read = allow('inventory:read', 'menu:write', 'suppliers:write');
const write = allow('inventory:write');

router.get('/movements', read, c.movements);
router.get('/alerts', read, c.alerts);
router.post('/ingredients/:id/movements', write, validate(v.movement), c.move);
crudRoutes(router, '/ingredients', c.ingredients, { read, write, create: validate(v.ingredient), update: validate(v.ingredient.partial()) });

export default router;
