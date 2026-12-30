import { Router } from 'express';
import * as c from './controller.js';
import * as v from './validation.js';
import { allow } from '../../middleware/permission.js';
import { validate } from '../../middleware/validate.js';
import { crudRoutes } from '../../utils/crud.js';

const router = Router();
const read = allow('menu:read');
const write = allow('menu:write');

router.get('/products/:id/recipes', read, c.getRecipes);
router.put('/products/:id/recipes', write, validate(v.recipe), c.saveRecipe);
crudRoutes(router, '/categories', c.categories, { read, write, create: validate(v.category), update: validate(v.category.partial()) });
crudRoutes(router, '/products', c.products, { read, write, create: validate(v.product), update: validate(v.product.partial()) });

export default router;
