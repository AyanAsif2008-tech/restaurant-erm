import { Customer, LoyaltyTransaction } from './model.js';
import { createService } from '../../utils/crud.js';
import { inTransaction } from '../../utils/transaction.js';
import { badRequest, notFound } from '../../utils/apiError.js';
import { Order } from '../orders/model.js';

export async function changePoints({ customerId, points, type, order, note, session }) {
  const customer = await Customer.findById(customerId).session(session);
  if (!customer) throw notFound('Customer');
  if (customer.points + points < 0 && type !== 'reverse') throw badRequest('Not enough loyalty points');
  const applied = Math.max(points, -customer.points);
  customer.points += applied;
  await customer.save({ session });
  if (applied) await LoyaltyTransaction.create([{ customer: customerId, points: applied, type, order, note }], { session });
  return customer;
}

const crud = createService(Customer, { search: ['name', 'phone', 'email'], label: 'Customer' });
export const customers = {
  ...crud,
  async remove(id) {
    if (await Order.exists({ customer: id })) throw badRequest('This customer has orders and cannot be deleted');
    return crud.remove(id);
  },
};

export async function history(id) {
  const customer = await crud.get(id);
  const [orders, loyalty] = await Promise.all([
    Order.find({ customer: id }).sort({ createdAt: -1 }).limit(50),
    LoyaltyTransaction.find({ customer: id }).sort({ createdAt: -1 }).limit(50),
  ]);
  return { customer, orders, loyalty };
}

export async function addFeedback(id, data) {
  const customer = await crud.get(id);
  customer.feedback.push(data);
  return customer.save();
}

export const adjustPoints = (id, { points, note }) =>
  inTransaction((session) => changePoints({ customerId: id, points, type: 'adjust', note, session }));
