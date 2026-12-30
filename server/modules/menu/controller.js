import * as service from './service.js';
import { createController } from '../../utils/crud.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { logActivity } from '../../utils/activity.js';

export const categories = createController(service.categories, 'category');
export const products = createController(service.products, 'product');
export const getRecipes = asyncHandler(async (req, res) => res.json(await service.getRecipes(req.params.id)));
export const saveRecipe = asyncHandler(async (req, res) => {
  const recipe = await service.saveRecipe(req.params.id, req.body);
  await logActivity(req.user, 'update', 'recipe', recipe._id);
  res.json(recipe);
});
