import { Table, Reservation } from './model.js';
import { Order } from '../orders/model.js';
import { KitchenOrder } from '../kitchen/model.js';
import { User } from '../users/model.js';
import { createService } from '../../utils/crud.js';
import { inTransaction } from '../../utils/transaction.js';
import { badRequest, notFound } from '../../utils/apiError.js';

const crud = createService(Table, { sort: { area: 1, name: 1 }, label: 'Table' });

/** Each table with its open order and next booking, so availability is always current. */
export async function overview() {
  const now = Date.now();
  const [tables, upcoming] = await Promise.all([
    Table.find().sort({ area: 1, name: 1 }).populate('waiter', 'name').populate('currentOrder', 'orderNo total paid status'),
    Reservation.find({ status: 'booked', to: { $gte: new Date(now) } }).sort({ from: 1 }),
  ]);
  return tables.map((t) => {
    const next = upcoming.find((r) => String(r.table) === String(t._id));
    const soon = next && next.from.getTime() - now < 3600000;
    return { ...t.toJSON(), nextReservation: next ?? null, availability: t.status === 'available' && soon ? 'reserved' : t.status };
  });
}

export const waiters = async () => (await User.find({ active: true }).populate('role'))
  .filter((u) => u.role.key === 'waiter').map((u) => ({ _id: u._id, name: u.name }));

export const tables = {
  ...crud,
  async remove(id) {
    const table = await crud.get(id);
    if (table.currentOrder) throw badRequest('This table has an open order');
    if (await Reservation.exists({ table: id, status: 'booked', to: { $gte: new Date() } })) throw badRequest('This table has upcoming reservations');
    return crud.remove(id);
  },
};

export async function setState(id, data) {
  const table = await crud.get(id);
  if (data.status && table.currentOrder) throw badRequest('This table has an open order');
  table.set(data);
  return table.save();
}

export function transfer(fromId, toId) {
  return inTransaction(async (session) => {
    const from = await Table.findById(fromId).session(session);
    const to = await Table.findById(toId).session(session);
    if (!from || !to) throw notFound('Table');
    if (!from.currentOrder) throw badRequest('There is no order to move');
    if (to.currentOrder) throw badRequest(`${to.name} is already occupied`);
    const order = await Order.findById(from.currentOrder).session(session);
    order.set({ table: to._id, tableName: to.name });
    await order.save({ session });
    await KitchenOrder.updateMany({ order: order._id }, { tableName: to.name }, { session });
    to.set({ currentOrder: order._id, status: 'occupied', waiter: from.waiter });
    from.set({ currentOrder: null, status: 'available', waiter: null });
    await to.save({ session });
    await from.save({ session });
    return to;
  });
}

export const reservations = () => Reservation.find({ to: { $gte: new Date(Date.now() - 24 * 3600000) } }).sort({ from: 1 }).populate('table', 'name seats');

export function reserve({ minutes, ...data }) {
  const to = new Date(data.from.getTime() + minutes * 60000);
  if (to < new Date()) throw badRequest('Choose a time in the future');
  return inTransaction(async (session) => {
    // Writing to the table first makes two simultaneous bookings conflict, so one retries.
    const table = await Table.findByIdAndUpdate(data.table, { $currentDate: { updatedAt: true } }, { session, returnDocument: 'after' });
    if (!table) throw notFound('Table');
    if (data.guests > table.seats) throw badRequest(`${table.name} seats ${table.seats}`);
    const clash = await Reservation.findOne({ table: data.table, status: { $in: ['booked', 'seated'] }, from: { $lt: to }, to: { $gt: data.from } }).session(session);
    if (clash) throw badRequest(`${table.name} is already booked for that time`);
    const [reservation] = await Reservation.create([{ ...data, to }], { session });
    return reservation;
  });
}

export async function setReservation(id, status) {
  const reservation = await Reservation.findById(id);
  if (!reservation) throw notFound('Reservation');
  const allowed = { booked: ['seated', 'cancelled', 'no_show'], seated: ['completed'] }[reservation.status] ?? [];
  if (!allowed.includes(status)) throw badRequest(`A ${reservation.status} reservation cannot become ${status}`);
  reservation.status = status;
  return reservation.save();
}
