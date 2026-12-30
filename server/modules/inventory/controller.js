import * as service from './service.js';
import { createController } from '../../utils/crud.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { logActivity } from '../../utils/activity.js';

export const ingredients = createController(service.ingredients, 'ingredient');
export const move = asyncHandler(async (req, res) => {
  const item = await service.recordMovement(req.params.id, req.body, req.user);
  await logActivity(req.user, `stock ${req.body.type}`, 'ingredient', item._id);
  res.json(item);
});
export const movements = asyncHandler(async (req, res) => res.json(await service.movements(req.query)));
export const alerts = asyncHandler(async (req, res) => res.json(await service.alerts()));
