import { Expense } from './model.js';
import { Payment, Transaction } from '../orders/model.js';
import { getConfig } from '../settings/service.js';
import { inTransaction } from '../../utils/transaction.js';
import { notFound } from '../../utils/apiError.js';
import { range, startOfDay } from '../../utils/dates.js';
import { sum } from '../../utils/money.js';

/** Noon local time keeps the expense on the chosen day in every report. */
const atNoon = async (key) => new Date(startOfDay(key, (await getConfig()).timezone).getTime() + 12 * 3600000);

export async function list(query) {
  const { filter, from, to } = range(query.from, query.to, (await getConfig()).timezone);
  const items = await Expense.find({ date: filter }).sort({ date: -1 });
  return { items, from, to, total: sum(items, (e) => e.amount) };
}

/** An expense, its payment and its cash book line are always saved or removed together. */
export async function save(id, data, user) {
  const date = await atNoon(data.date);
  return inTransaction(async (session) => {
    const expense = id ? await Expense.findById(id).session(session) : new Expense({ user: user._id });
    if (!expense) throw notFound('Expense');
    expense.set({ ...data, date });
    await expense.save({ session });
    await removeMoney(expense._id, session);
    const [payment] = await Payment.create([{ kind: 'expense', method: data.method, amount: data.amount, expense: expense._id, user: user._id }], { session });
    await Transaction.create([{ direction: 'out', category: 'expenses', amount: data.amount, method: data.method, payment: payment._id, description: data.description, date }], { session });
    return expense;
  });
}

async function removeMoney(expenseId, session) {
  const payments = await Payment.find({ expense: expenseId }).session(session);
  await Transaction.deleteMany({ payment: { $in: payments.map((p) => p._id) } }, { session });
  await Payment.deleteMany({ expense: expenseId }, { session });
}

export function remove(id) {
  return inTransaction(async (session) => {
    const expense = await Expense.findByIdAndDelete(id, { session });
    if (!expense) throw notFound('Expense');
    await removeMoney(id, session);
    return expense;
  });
}

export async function cashBook(query) {
  const { filter } = range(query.from, query.to, (await getConfig()).timezone);
  return Transaction.find({ date: filter }).sort({ date: -1 }).limit(500);
}
