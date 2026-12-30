import * as service from './service.js';
import { createController } from '../../utils/crud.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { logActivity } from '../../utils/activity.js';

export const tables = createController(service.tables, 'table');
export const overview = asyncHandler(async (req, res) => res.json(await service.overview()));
export const waiters = asyncHandler(async (req, res) => res.json(await service.waiters()));
export const reservations = asyncHandler(async (req, res) => res.json(await service.reservations()));
const logged = (action, entity, work, code = 200) => asyncHandler(async (req, res) => {
  const doc = await work(req);
  await logActivity(req.user, action, entity, doc._id);
  res.status(code).json(doc);
});
export const setState = logged('update', 'table', (req) => service.setState(req.params.id, req.body));
export const transfer = logged('transfer', 'table', (req) => service.transfer(req.params.id, req.body.to));
export const reserve = logged('create', 'reservation', (req) => service.reserve(req.body), 201);
export const setReservation = logged('update', 'reservation', (req) => service.setReservation(req.params.id, req.body.status));
