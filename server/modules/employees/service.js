import { Shift, Employee, Attendance, Leave } from './model.js';
import { Payment, Transaction } from '../orders/model.js';
import { getConfig } from '../settings/service.js';
import { createService } from '../../utils/crud.js';
import { inTransaction } from '../../utils/transaction.js';
import { badRequest, notFound } from '../../utils/apiError.js';
import { dayKey } from '../../utils/dates.js';
import { can } from '../../utils/permissions.js';

const crud = createService(Employee, { search: ['name', 'position', 'phone'], sort: { name: 1 }, populate: 'shift', label: 'Employee' });

/** Salary is only included for roles that may see it. */
const hideSalary = (doc, user) => {
  const out = doc.toJSON();
  if (!can(user.role.permissions, 'staff:salary') && !can(user.role.permissions, 'staff:write')) delete out.salary;
  return out;
};

export const employees = {
  ...crud,
  create: (data, user) => Employee.create({ ...data, branch: user.branch }),
  async remove(id) {
    if ((await Attendance.exists({ employee: id })) || (await Payment.exists({ employee: id }))) throw badRequest('This employee has records. Mark them inactive instead');
    return crud.remove(id);
  },
};
export async function listEmployees(query, user) {
  const result = await crud.list(query);
  return { ...result, items: result.items.map((e) => hideSalary(e, user)) };
}

const shiftCrud = createService(Shift, { sort: { start: 1 } });
export const shifts = {
  ...shiftCrud,
  async remove(id) {
    if (await Employee.exists({ shift: id })) throw badRequest('Employees are assigned to this shift');
    return shiftCrud.remove(id);
  },
};

export const today = async () => dayKey(new Date(), (await getConfig()).timezone);

export async function attendanceFor(date) {
  return Attendance.find({ date: date || (await today()) });
}

export async function mark({ employee, status }) {
  if (!(await Employee.exists({ _id: employee, active: true }))) throw notFound('Employee');
  const date = await today();
  const record = (await Attendance.findOne({ employee, date })) ?? new Attendance({ employee, date });
  if (status === 'on_duty' && !record.checkIn) record.checkIn = new Date();
  if (status === 'off_duty') {
    if (!record.checkIn) throw badRequest('This employee has not checked in today');
    record.checkOut = new Date();
  }
  if (status === 'on_duty') record.checkOut = undefined;
  record.status = status;
  return record.save();
}

export const leaves = () => Leave.find().sort({ createdAt: -1 }).limit(200).populate('employee', 'name position');

export async function requestLeave(data) {
  if (!(await Employee.exists({ _id: data.employee }))) throw notFound('Employee');
  if (await Leave.exists({ employee: data.employee, status: { $ne: 'rejected' }, from: { $lte: data.to }, to: { $gte: data.from } })) throw badRequest('Leave already exists for those dates');
  return Leave.create(data);
}

export async function decideLeave(id, status) {
  const leave = await Leave.findById(id);
  if (!leave) throw notFound('Leave request');
  if (leave.status !== 'pending') throw badRequest('This request was already decided');
  leave.status = status;
  return leave.save();
}

export const salaryHistory = () => Payment.find({ kind: 'salary' }).sort({ createdAt: -1 }).limit(200).populate('employee', 'name position');

export function paySalary(employeeId, { period, amount, method }, user) {
  return inTransaction(async (session) => {
    const employee = await Employee.findById(employeeId).session(session);
    if (!employee) throw notFound('Employee');
    if (await Payment.exists({ kind: 'salary', employee: employeeId, period }).session(session)) throw badRequest(`${employee.name} was already paid for ${period}`);
    const [payment] = await Payment.create([{ kind: 'salary', method, amount, period, employee: employeeId, user: user._id }], { session });
    await Transaction.create([{ direction: 'out', category: 'salaries', amount, method, payment: payment._id, description: `${employee.name} ${period}` }], { session });
    return payment;
  });
}
