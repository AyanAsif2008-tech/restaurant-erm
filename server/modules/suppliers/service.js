import { Supplier, Purchase } from './model.js';
import { Ingredient } from '../inventory/model.js';
import { Payment, Transaction } from '../orders/model.js';
import { changeStock } from '../inventory/service.js';
import { nextNumber } from '../settings/service.js';
import { createService } from '../../utils/crud.js';
import { inTransaction } from '../../utils/transaction.js';
import { badRequest, notFound } from '../../utils/apiError.js';
import { round2, round3, sum } from '../../utils/money.js';

const crud = createService(Supplier, { search: ['name', 'contact', 'phone'] });
export const suppliers = {
  ...crud,
  async remove(id) {
    if (await Purchase.exists({ supplier: id })) throw badRequest('This supplier has purchase history and cannot be deleted');
    return crud.remove(id);
  },
};

export const purchases = () => Purchase.find().sort({ createdAt: -1 }).limit(200).populate('supplier', 'name');

export async function createPurchase(data, user) {
  if (!(await Supplier.exists({ _id: data.supplier }))) throw notFound('Supplier');
  if (new Set(data.items.map((i) => i.ingredient)).size !== data.items.length) throw badRequest('List each ingredient once');
  const found = await Ingredient.find({ _id: { $in: data.items.map((i) => i.ingredient) } });
  const items = data.items.map((line) => {
    const ingredient = found.find((i) => String(i._id) === line.ingredient);
    if (!ingredient) throw notFound('Ingredient');
    return { ...line, name: ingredient.name, unit: ingredient.unit };
  });
  return Purchase.create({ ...data, items, total: sum(items, (i) => i.qty * i.unitCost), poNo: `PO-${1000 + (await nextNumber('purchase'))}`, createdBy: user._id });
}

async function load(id, session) {
  const purchase = await Purchase.findById(id).session(session);
  if (!purchase) throw notFound('Purchase order');
  return purchase;
}

export function receive(id, lines, user) {
  return inTransaction(async (session) => {
    const purchase = await load(id, session);
    if (!['ordered', 'partial'].includes(purchase.status)) throw badRequest(`This order is ${purchase.status}`);
    let count = 0;
    for (const line of lines.filter((l) => l.qty > 0)) {
      const item = purchase.items.find((i) => String(i.ingredient) === line.ingredient);
      if (!item) throw badRequest('That ingredient is not on this order');
      if (round3(item.received + line.qty) > item.qty) throw badRequest(`Cannot receive more ${item.name} than ordered`);
      await changeStock({ ingredientId: item.ingredient, delta: line.qty, type: 'purchase', session, user, purchase: purchase._id, reason: purchase.poNo, unitCost: item.unitCost, expiry: line.expiry ? new Date(line.expiry) : undefined });
      item.received = round3(item.received + line.qty);
      purchase.receivedValue = round2(purchase.receivedValue + line.qty * item.unitCost);
      count += 1;
    }
    if (!count) throw badRequest('Enter a received quantity');
    purchase.status = purchase.items.every((i) => i.received >= i.qty) ? 'received' : 'partial';
    return purchase.save({ session });
  });
}

export async function cancel(id) {
  const purchase = await load(id, null);
  if (purchase.status !== 'ordered') throw badRequest('Only an order with nothing received can be cancelled');
  if (purchase.paid > 0) throw badRequest('This order already has payments');
  purchase.status = 'cancelled';
  return purchase.save();
}

export function pay(id, { method, amount, reference }, user) {
  return inTransaction(async (session) => {
    const purchase = await load(id, session);
    const due = round2(purchase.receivedValue - purchase.paid);
    if (amount > due + 0.001) throw badRequest(`You owe ${due} for goods received so far`);
    const [payment] = await Payment.create([{ kind: 'supplier', method, amount, reference, purchase: id, user: user._id }], { session });
    await Transaction.create([{ direction: 'out', category: 'supplier payments', amount, method, payment: payment._id, description: purchase.poNo }], { session });
    purchase.paid = round2(purchase.paid + amount);
    return purchase.save({ session });
  });
}

export const paymentHistory = () => Payment.find({ kind: 'supplier' }).sort({ createdAt: -1 }).limit(200)
  .populate({ path: 'purchase', select: 'poNo supplier', populate: { path: 'supplier', select: 'name' } });
