import * as service from './service.js';
import { saveImage } from '../settings/service.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { logActivity } from '../../utils/activity.js';

export const login = asyncHandler(async (req, res) => {
  const result = await service.login(req.body);
  await logActivity({ _id: result.user.id, name: result.user.name }, 'login', 'session');
  res.json(result);
});
export const me = (req, res) => res.json(req.customer ? service.customerProfile(req.customer) : service.profile(req.user));
export const signUpStaff = asyncHandler(async (req, res) => {
  const user = await service.signUpStaff(req.body);
  await logActivity(user, 'sign up', 'user', user._id);
  res.status(201).json({ ok: true });
});
export const signUpCustomer = asyncHandler(async (req, res) => {
  const customer = await service.signUpCustomer(req.body);
  await logActivity({ name: customer.name }, 'sign up', 'customer', customer._id);
  res.status(201).json({ ok: true });
});
export const changePassword = asyncHandler(async (req, res) => res.json(await service.changePassword(req, req.body)));
export const updateProfile = asyncHandler(async (req, res) => {
  const saved = await service.updateProfile(req, req.body);
  if (req.user) await logActivity(req.user, 'update', 'profile', saved.id);
  res.json(saved);
});
export const uploadPhoto = asyncHandler(async (req, res) => res.status(201).json({ url: await saveImage(req.body.data) }));
