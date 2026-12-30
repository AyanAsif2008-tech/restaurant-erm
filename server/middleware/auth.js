import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../modules/users/model.js';
import { Customer } from '../modules/customers/model.js';
import { ApiError } from '../utils/apiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function readToken(token) {
  try { return jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] }); }
  catch { throw new ApiError(401, 'Your session has expired. Sign in again'); }
}

const bearer = (req) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new ApiError(401, 'Sign in to continue');
  return token;
};

/** Returns the active staff user for a token. Role permissions are read fresh from the database. */
export async function userFromToken(token) {
  const payload = readToken(token);
  if (payload.t === 'c') throw new ApiError(401, 'Sign in with a staff account');
  const user = await User.findById(payload.sub).populate('role');
  if (!user || !user.active || !user.role || user.tokenVersion !== payload.v) throw new ApiError(401, 'Sign in again');
  return user;
}

async function customerFromToken(token) {
  const payload = readToken(token);
  const customer = payload.t === 'c' ? await Customer.findById(payload.sub) : null;
  if (!customer || (payload.v ?? 0) !== customer.tokenVersion) throw new ApiError(401, 'Sign in again');
  return customer;
}

export const authenticate = asyncHandler(async (req, res, next) => {
  req.user = await userFromToken(bearer(req));
  next();
});

export const authenticateCustomer = asyncHandler(async (req, res, next) => {
  req.customer = await customerFromToken(bearer(req));
  next();
});

/** For routes that both staff and customers call. */
export const authenticateAny = (req, res, next) => {
  let isCustomer = false;
  try { isCustomer = readToken(bearer(req)).t === 'c'; } catch (error) { return next(error); }
  return (isCustomer ? authenticateCustomer : authenticate)(req, res, next);
};
