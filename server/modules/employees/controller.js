import * as service from './service.js';
import { createController } from '../../utils/crud.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { logActivity } from '../../utils/activity.js';

export const employees = createController(service.employees, 'employee');
export const list = asyncHandler(async (req, res) => res.json(await service.listEmployees(req.query, req.user)));
export const shifts = createController(service.shifts, 'shift');
export const attendance = asyncHandler(async (req, res) => res.json(await service.attendanceFor(req.query.date)));
export const leaves = asyncHandler(async (req, res) => res.json(await service.leaves()));
export const salaries = asyncHandler(async (req, res) => res.json(await service.salaryHistory()));
const logged = (action, entity, work) => asyncHandler(async (req, res) => {
  const doc = await work(req);
  await logActivity(req.user, action, entity, doc._id);
  res.json(doc);
});
export const mark = logged('mark', 'attendance', (req) => service.mark(req.body));
export const requestLeave = logged('create', 'leave', (req) => service.requestLeave(req.body));
export const decideLeave = logged('decide', 'leave', (req) => service.decideLeave(req.params.id, req.body.status));
export const paySalary = logged('payment', 'salary', (req) => service.paySalary(req.params.id, req.body, req.user));
