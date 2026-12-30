import { KitchenOrder } from './model.js';
import { Order, OrderStatusHistory } from '../orders/model.js';
import { releaseTable } from '../orders/service.js';
import { inTransaction } from '../../utils/transaction.js';
import { badRequest, notFound } from '../../utils/apiError.js';

const NEXT = { pending: 'preparing', preparing: 'ready', ready: 'completed' };
const RANK = ['pending', 'preparing', 'ready', 'completed'];

/** Open tickets, plus the ones finished in the last 6 hours. */
export const board = () => KitchenOrder.find({
  $or: [{ status: { $in: ['pending', 'preparing', 'ready'] } }, { status: 'completed', completedAt: { $gte: new Date(Date.now() - 6 * 3600000) } }],
}).sort({ createdAt: 1 }).limit(200);

export function advance(ticketId, status, user) {
  return inTransaction(async (session) => {
    const ticket = await KitchenOrder.findById(ticketId).session(session);
    if (!ticket) throw notFound('Ticket');
    if (NEXT[ticket.status] !== status) throw badRequest(`A ${ticket.status} ticket cannot move to ${status}`);
    ticket.status = status;
    ticket[{ preparing: 'startedAt', ready: 'readyAt', completed: 'completedAt' }[status]] = new Date();
    await ticket.save({ session });

    // An order is only as far along as its slowest ticket.
    const tickets = await KitchenOrder.find({ order: ticket.order, status: { $ne: 'cancelled' } }).session(session);
    const slowest = RANK[Math.min(...tickets.map((t) => RANK.indexOf(t.status)))];
    const order = await Order.findById(ticket.order).session(session);
    if (order.status !== slowest) {
      order.status = slowest;
      if (slowest === 'completed') order.completedAt = new Date();
      await order.save({ session });
      await OrderStatusHistory.create([{ order: order._id, status: slowest, user: user._id }], { session });
      if (slowest === 'completed') await releaseTable(order.table, session);
    }
    return ticket;
  });
}
