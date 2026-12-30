import * as service from './service.js';
import { createController } from '../../utils/crud.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { logActivity } from '../../utils/activity.js';
import { notFound } from '../../utils/apiError.js';

export const branches = createController(service.branches, 'branch');
export const getAll = asyncHandler(async (req, res) => res.json(await service.getAll()));
export const saveRestaurant = asyncHandler(async (req, res) => {
  const doc = await service.saveRestaurant(req.body);
  await logActivity(req.user, 'update', 'restaurant', doc._id);
  res.json(doc);
});
export const saveConfig = asyncHandler(async (req, res) => {
  const doc = await service.saveConfig(req.body);
  await logActivity(req.user, 'update', 'settings', doc._id);
  res.json(doc);
});
export const upload = asyncHandler(async (req, res) => res.status(201).json({ url: await service.saveImage(req.body.data) }));
export const image = asyncHandler(async (req, res) => {
  const found = await service.findImage(req.params.id);
  if (!found) throw notFound('Image');
  res.set({ 'Content-Type': found.type, 'Cache-Control': 'public, max-age=31536000, immutable' }).send(found.data);
});
export const activity = asyncHandler(async (req, res) => res.json(await service.listActivity()));
export const notifications = asyncHandler(async (req, res) => res.json(await service.listNotifications(req.user)));
export const readNotifications = asyncHandler(async (req, res) => {
  await service.markNotificationsRead(req.user);
  res.json({ ok: true });
});
