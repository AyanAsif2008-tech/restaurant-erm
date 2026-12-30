import * as service from './service.js';
import { logActivity } from '../../utils/activity.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

export const settings = asyncHandler(async (req, res) => res.json(await service.settings()));
export const overview = asyncHandler(async (req, res) => res.json(await service.overview(req.customer)));
export const feedback = asyncHandler(async (req, res) => {
  await service.addFeedback(req.customer, req.body);
  res.status(201).json({ ok: true });
});
export const order = asyncHandler(async (req, res) => {
  const order = await service.placeOrder(req.customer, req.body);
  await logActivity({ name: req.customer.name }, 'online order', 'order', order._id);
  res.status(201).json({ orderNo: order.orderNo, total: order.total });
});
