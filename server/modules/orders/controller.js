import * as service from './service.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { logActivity } from '../../utils/activity.js';

export const list = asyncHandler(async (req, res) => res.json(await service.list(req.query)));
export const get = asyncHandler(async (req, res) => res.json(await service.get(req.params.id)));
export const pay = asyncHandler(async (req, res) => {
  const order = await service.pay(req.params.id, req.body, req.user);
  await logActivity(req.user, 'payment', 'order', order._id);
  res.json(order);
});
export const cancel = asyncHandler(async (req, res) => {
  const order = await service.cancel(req.params.id, req.body.reason, req.user);
  await logActivity(req.user, 'cancel', 'order', order._id);
  res.json(order);
});
