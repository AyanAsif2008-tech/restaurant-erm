import { Order, OrderItem, OrderStatusHistory, Payment, Transaction } from './model.js';
import { KitchenOrder } from '../kitchen/model.js';
import { Table } from '../tables/model.js';
import { changeStock } from '../inventory/service.js';
import { changePoints } from '../customers/service.js';
import { getConfig } from '../settings/service.js';
import { inTransaction } from '../../utils/transaction.js';
import { escapeRegex } from '../../utils/crud.js';
import { ApiError, badRequest, notFound } from '../../utils/apiError.js';
import { can } from '../../utils/permissions.js';
import { range } from '../../utils/dates.js';
import { round2, sum } from '../../utils/money.js';

export async function list(query) {
  const filter = {};
  if (query.status) filter.status = query.status;
  if (query.type) filter.type = query.type;
  if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;
  if (query.open) filter.$and = [{ status: { $ne: 'cancelled' } }, { $or: [{ status: { $ne: 'completed' } }, { paymentStatus: { $ne: 'paid' } }] }];
  if (query.from || query.to) filter.createdAt = range(query.from, query.to, (await getConfig()).timezone).filter;
  if (query.search) {
    const re = new RegExp(escapeRegex(query.search), 'i');
    const itemOrders = await OrderItem.find({ name: re }).distinct('order');
    filter.$or = [{ orderNo: re }, { invoiceNo: re }, { customerName: re }, { phone: re }, { tableName: re }, { _id: { $in: itemOrders } }];
  }
  const limit = Math.min(200, Number(query.limit) || 50);
  const page = Math.max(1, Number(query.page) || 1);
  const [items, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).populate('items', '-stockUsed'),
    Order.countDocuments(filter),
  ]);
  return { items, total, page, limit };
}

export async function get(id) {
  const order = await Order.findById(id).populate('items', '-stockUsed').populate('waiter createdBy', 'name');
  if (!order) throw notFound('Order');
  const [payments, history] = await Promise.all([
    Payment.find({ order: id }).sort({ createdAt: 1 }),
    OrderStatusHistory.find({ order: id }).sort({ createdAt: 1 }).populate('user', 'name'),
  ]);
  return { ...order.toJSON(), payments, history };
}

/** Frees the table once no unfinished order is left on it. */
export async function releaseTable(tableId, session) {
  if (!tableId) return;
  const busy = await Order.findOne({
    table: tableId, status: { $ne: 'cancelled' },
    $or: [{ status: { $ne: 'completed' } }, { paymentStatus: { $in: ['unpaid', 'partial'] } }],
  }).session(session);
  await Table.updateOne({ _id: tableId }, busy ? { currentOrder: busy._id, status: 'occupied' } : { currentOrder: null, status: 'available', waiter: null }, { session });
}

export async function addPayment(order, { method, amount, reference }, user, session) {
  if (order.status === 'cancelled') throw badRequest('This order was cancelled');
  const due = round2(order.total - order.paid);
  if (due <= 0) throw badRequest('This order is already paid');
  if (amount > due + 0.001) throw badRequest(`Amount is more than the balance of ${due}`);
  const [payment] = await Payment.create([{ kind: 'sale', method, amount, reference, order: order._id, user: user._id }], { session });
  await Transaction.create([{ direction: 'in', category: 'sales', amount, method, payment: payment._id, description: order.invoiceNo }], { session });
  order.paid = round2(order.paid + amount);
  order.paymentStatus = order.paid >= order.total ? 'paid' : 'partial';
  if (order.paymentStatus === 'paid') await markPaid(order, session);
}

/** Runs once when an order becomes fully paid: stamps the date and gives loyalty points. */
export async function markPaid(order, session) {
  order.paymentStatus = 'paid';
  order.paidAt = new Date();
  if (order.customer) {
    const { loyaltySpendPerPoint } = await getConfig(session);
    const points = Math.floor(order.total / loyaltySpendPerPoint);
    if (points) await changePoints({ customerId: order.customer, points, type: 'earn', order: order._id, session });
  }
}

export function pay(id, data, user) {
  return inTransaction(async (session) => {
    const order = await Order.findById(id).session(session);
    if (!order) throw notFound('Order');
    await addPayment(order, data, user, session);
    await order.save({ session });
    await releaseTable(order.table, session);
    return order;
  });
}

export function cancel(id, reason, user) {
  return inTransaction(async (session) => {
    const order = await Order.findById(id).session(session);
    if (!order) throw notFound('Order');
    if (order.status === 'cancelled') throw badRequest('Already cancelled');
    if (order.paid > 0 && !can(user.role.permissions, 'orders:refund')) throw new ApiError(403, 'Only a role with refund permission can cancel a paid order');

    // Ingredients go back to stock only if the kitchen has not started cooking them.
    const tickets = await KitchenOrder.find({ order: id }).session(session);
    const untouched = tickets.filter((t) => t.status === 'pending').flatMap((t) => t.orderItems.map(String));
    const items = await OrderItem.find({ order: id }).session(session);
    for (const item of items.filter((i) => untouched.includes(String(i._id)))) {
      for (const used of item.stockUsed) {
        await changeStock({ ingredientId: used.ingredient, delta: used.qty, type: 'return', session, user, order: id, reason: `Cancelled ${order.orderNo}`, allowNegative: true });
      }
      item.stockUsed = [];
      await item.save({ session });
    }

    if (order.paid > 0) {
      const sales = await Payment.find({ order: id, kind: 'sale' }).session(session);
      for (const method of [...new Set(sales.map((p) => p.method))]) {
        const amount = sum(sales.filter((p) => p.method === method), (p) => p.amount);
        const [refund] = await Payment.create([{ kind: 'refund', method, amount, order: id, user: user._id }], { session });
        await Transaction.create([{ direction: 'out', category: 'refunds', amount, method, payment: refund._id, description: order.invoiceNo }], { session });
      }
      order.paymentStatus = 'refunded';
    }
    if (order.customer) {
      if (order.paidAt) {
        const earned = Math.floor(order.total / (await getConfig(session)).loyaltySpendPerPoint);
        if (earned) await changePoints({ customerId: order.customer, points: -earned, type: 'reverse', order: id, session });
      }
      if (order.pointsRedeemed) await changePoints({ customerId: order.customer, points: order.pointsRedeemed, type: 'reverse', order: id, session });
    }

    order.status = 'cancelled';
    order.cancelReason = reason;
    await order.save({ session });
    await KitchenOrder.updateMany({ order: id, status: { $ne: 'completed' } }, { status: 'cancelled' }, { session });
    await OrderStatusHistory.create([{ order: id, status: 'cancelled', note: reason, user: user._id }], { session });
    await releaseTable(order.table, session);
    return order;
  });
}
