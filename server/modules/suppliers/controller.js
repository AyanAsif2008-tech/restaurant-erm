import * as service from './service.js';
import { createController } from '../../utils/crud.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { logActivity } from '../../utils/activity.js';

export const suppliers = createController(service.suppliers, 'supplier');
export const purchases = asyncHandler(async (req, res) => res.json(await service.purchases()));
export const payments = asyncHandler(async (req, res) => res.json(await service.paymentHistory()));
const logged = (action, work) => asyncHandler(async (req, res) => {
  const doc = await work(req);
  await logActivity(req.user, action, 'purchase', doc._id);
  res.json(doc);
});
export const create = logged('create', (req) => service.createPurchase(req.body, req.user));
export const receive = logged('receive', (req) => service.receive(req.params.id, req.body.items, req.user));
export const cancel = logged('cancel', (req) => service.cancel(req.params.id));
export const pay = logged('payment', (req) => service.pay(req.params.id, req.body, req.user));
