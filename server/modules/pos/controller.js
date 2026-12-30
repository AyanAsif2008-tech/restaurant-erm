import * as service from './service.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { logActivity } from '../../utils/activity.js';

export const createOrder = asyncHandler(async (req, res) => {
  const order = await service.createOrder(req.body, req.user);
  await logActivity(req.user, 'create', 'order', order._id);
  res.status(201).json(order);
});
export const addItems = asyncHandler(async (req, res) => {
  const order = await service.addItems(req.params.id, req.body.items, req.user);
  await logActivity(req.user, 'add items', 'order', order._id);
  res.json(order);
});
