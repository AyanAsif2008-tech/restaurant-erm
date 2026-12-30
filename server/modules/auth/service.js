import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { User, Role, Customer, Branch } from './model.js';
import { env } from '../../config/env.js';
import { ApiError, badRequest } from '../../utils/apiError.js';
import { hashPassword } from '../users/service.js';

export const profile = (user) => ({
  id: user._id, name: user.name, email: user.email, phone: user.phone, photo: user.photo,
  role: { key: user.role.key, name: user.role.name }, permissions: user.role.permissions,
});

const sign = (user) => jwt.sign({ sub: String(user._id), v: user.tokenVersion }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

export const customerProfile = (c) => ({ id: c._id, kind: 'customer', name: c.name, email: c.email, phone: c.phone, address: c.address, photo: c.photo });

const signCustomer = (customer) => jwt.sign({ sub: String(customer._id), t: 'c', v: customer.tokenVersion }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

/** One sign-in form for everyone: staff accounts are checked first, then customers. */
export async function login({ email, password }) {
  const address = email.toLowerCase();
  const user = await User.findOne({ email: address }).select('+passwordHash').populate('role');
  if (user && (await bcrypt.compare(password, user.passwordHash))) {
    if (user.pending) throw new ApiError(403, 'Your account is waiting for approval from the administrator');
    if (!user.active) throw new ApiError(401, 'Wrong email or password');
    return { token: sign(user), user: profile(user) };
  }
  const customer = await Customer.findOne({ email: address, passwordHash: { $exists: true } }).select('+passwordHash');
  if (customer && (await bcrypt.compare(password, customer.passwordHash))) {
    return { token: signCustomer(customer), user: customerProfile(customer) };
  }
  throw new ApiError(401, 'Wrong email or password');
}

async function assertEmailFree(email) {
  if ((await User.exists({ email })) || (await Customer.exists({ email, passwordHash: { $exists: true } }))) {
    throw new ApiError(409, 'That email already has an account. Sign in instead');
  }
}

/** Staff accounts start switched off until an administrator approves them. */
export async function signUpStaff({ name, email, password, role }) {
  const address = email.toLowerCase();
  await assertEmailFree(address);
  const found = await Role.findOne({ key: role });
  if (!found) throw badRequest('The system is not set up yet. Run the seed script first');
  const branch = await Branch.findOne();
  return User.create({ name, email: address, role: found._id, branch: branch?._id, active: false, pending: true, passwordHash: await hashPassword(password) });
}

/** Matches "0300 1234567", "03001234567" and "+92 300 1234567" as one number. */
function phonePattern(phone) {
  const digits = phone.replace(/\D/g, '').replace(/^(0092|92|0)(?=\d{10}$)/, '');
  return new RegExp(`^\\D*(0\\D*0\\D*9\\D*2\\D*|9\\D*2\\D*|0\\D*)?${digits.split('').join('\\D*')}\\D*$`);
}

export async function signUpCustomer({ name, email, phone, password, address }) {
  const mail = email.toLowerCase();
  await assertEmailFree(mail);
  const existing = await Customer.findOne({ phone: phonePattern(phone) }).select('+passwordHash');
  const passwordHash = await hashPassword(password);
  if (!existing) return Customer.create({ name, email: mail, phone, address, passwordHash });
  // Knowing a phone number must not be enough to take over someone's order history.
  if (existing.passwordHash || existing.email !== mail) {
    throw new ApiError(409, 'This phone number is already on file. Ask our staff to add your email to your customer profile, then sign up with that email');
  }
  existing.passwordHash = passwordHash;
  return existing.save();
}

/** `account` is { user } for staff or { customer }. */
export async function changePassword({ user, customer }, { current, next }) {
  const Model = user ? User : Customer;
  const account = await Model.findById((user ?? customer)._id).select('+passwordHash');
  if (!(await bcrypt.compare(current, account.passwordHash))) throw badRequest('Current password is wrong');
  account.passwordHash = await hashPassword(next);
  account.tokenVersion += 1; // signs out other devices
  await account.save();
  if (!user) return { token: signCustomer(account) };
  await account.populate('role');
  return { token: sign(account) };
}

export async function updateProfile({ user, customer }, { currentPassword, address, ...data }) {
  const Model = user ? User : Customer;
  const account = await Model.findById((user ?? customer)._id).select('+passwordHash');
  const email = data.email.toLowerCase();
  if (email !== account.email) {
    if (!currentPassword || !(await bcrypt.compare(currentPassword, account.passwordHash))) throw badRequest('Enter your current password to change the email');
    await assertEmailFree(email);
  }
  if (customer && (data.phone ?? '').replace(/\D/g, '').length < 7) throw badRequest('Enter a full phone number');
  if (customer && data.phone !== account.phone) {
    if (await Customer.exists({ _id: { $ne: account._id }, phone: phonePattern(data.phone) })) throw new ApiError(409, 'That phone number belongs to another customer');
  }
  account.set({ ...data, email, ...(customer && { address }) });
  await account.save();
  if (!user) return customerProfile(account);
  await account.populate('role');
  return profile(account);
}
