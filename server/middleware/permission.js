import { ApiError } from '../utils/apiError.js';
import { can } from '../utils/permissions.js';

/** Allows the request when the user's role has at least one of the permissions. */
export const allow = (...needed) => (req, res, next) =>
  needed.some((p) => can(req.user.role.permissions, p))
    ? next()
    : next(new ApiError(403, 'Your role does not have permission for this action'));
