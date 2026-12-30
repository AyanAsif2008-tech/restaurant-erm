import * as service from './service.js';
import { createController } from '../../utils/crud.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { logActivity } from '../../utils/activity.js';

export const customers = createController(service.customers, 'customer');
export const history = asyncHandler(async (req, res) => res.json(await service.history(req.params.id)));
export const feedback = asyncHandler(async (req, res) => res.status(201).json(await service.addFeedback(req.params.id, req.body)));
export const points = asyncHandler(async (req, res) => {
  const customer = await service.adjustPoints(req.params.id, req.body);
  await logActivity(req.user, 'adjust points', 'customer', customer._id);
  res.json(customer);
});
