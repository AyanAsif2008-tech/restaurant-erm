import * as service from './service.js';
import { EXPENSE_CATEGORIES } from './model.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { logActivity } from '../../utils/activity.js';

export const list = asyncHandler(async (req, res) => res.json({ ...(await service.list(req.query)), categories: EXPENSE_CATEGORIES }));
export const cashBook = asyncHandler(async (req, res) => res.json(await service.cashBook(req.query)));
const logged = (action, work) => asyncHandler(async (req, res) => {
  const doc = await work(req);
  await logActivity(req.user, action, 'expense', doc._id);
  res.json(doc);
});
export const create = logged('create', (req) => service.save(null, req.body, req.user));
export const update = logged('update', (req) => service.save(req.params.id, req.body, req.user));
export const remove = logged('delete', (req) => service.remove(req.params.id));
