import * as service from './service.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { logActivity } from '../../utils/activity.js';

export const board = asyncHandler(async (req, res) => res.json(await service.board()));
export const advance = asyncHandler(async (req, res) => {
  const ticket = await service.advance(req.params.id, req.body.status, req.user);
  await logActivity(req.user, ticket.status, 'kitchen ticket', ticket._id);
  res.json(ticket);
});
