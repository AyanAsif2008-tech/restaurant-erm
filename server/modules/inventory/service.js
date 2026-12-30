// Every stock change in the system goes through changeStock(), so balances stay accurate.
import { Ingredient, StockMovement } from './model.js';
import { Notification } from '../settings/model.js';
import { createService } from '../../utils/crud.js';
import { inTransaction } from '../../utils/transaction.js';
import { badRequest, notFound } from '../../utils/apiError.js';
import { round2, round3 } from '../../utils/money.js';
import { getConfig } from '../settings/service.js';

const byExpiry = (a, b) => (a.expiry?.getTime() ?? Infinity) - (b.expiry?.getTime() ?? Infinity);

export async function changeStock({ ingredientId, delta, type, session, user, reason, order, purchase, expiry, unitCost, allowNegative }) {
  const item = await Ingredient.findById(ingredientId).session(session);
  if (!item) throw notFound('Ingredient');
  const before = item.stock;
  const after = round3(before + delta);
  if (after < 0 && !allowNegative) throw badRequest(`Not enough ${item.name} in stock (${before} ${item.unit} left)`);

  if (delta > 0) {
    if (unitCost > 0 && after > 0) { // weighted average cost
      item.costPerUnit = round2((Math.max(before, 0) * item.costPerUnit + delta * unitCost) / (Math.max(before, 0) + delta));
    }
    const added = round3(Math.min(delta, Math.max(after, 0)));
    if (added > 0) item.batches.push({ qty: added, expiry: expiry || undefined });
  } else {
    let remaining = -delta;
    for (const batch of [...item.batches].sort(byExpiry)) {
      const used = Math.min(batch.qty, remaining);
      batch.qty = round3(batch.qty - used);
      remaining = round3(remaining - used);
      if (remaining <= 0) break;
    }
    item.batches = item.batches.filter((b) => b.qty > 0);
  }
  item.stock = after;
  await item.save({ session });

  const cost = unitCost ?? item.costPerUnit;
  await StockMovement.create([{ ingredient: item._id, type, qty: round3(delta), balanceAfter: after, unitCost: cost, reason, order, purchase, user: user?._id }], { session });

  if (before > item.minStock && after <= item.minStock) {
    await Notification.create([{ type: 'low_stock', message: `${item.name} is low: ${after} ${item.unit} left`, ref: item._id, audience: 'inventory:read' }], { session });
  }
  return { item, cost };
}

const crud = createService(Ingredient, { sort: { name: 1 }, label: 'Ingredient' });
export const ingredients = {
  ...crud,
  async remove(id) {
    if (await StockMovement.exists({ ingredient: id })) throw badRequest('This ingredient has stock history and cannot be deleted');
    return crud.remove(id);
  },
};

export function recordMovement(ingredientId, data, user) {
  return inTransaction(async (session) => {
    const current = await Ingredient.findById(ingredientId).session(session);
    if (!current) throw notFound('Ingredient');
    const delta = data.type === 'adjustment' ? round3(data.qty - current.stock) : data.type === 'in' ? data.qty : -data.qty;
    const { item } = await changeStock({
      ingredientId, delta, type: data.type, session, user, reason: data.reason,
      expiry: data.expiry ? new Date(data.expiry) : undefined,
      unitCost: data.type === 'in' ? data.unitCost : undefined,
    });
    return item;
  });
}

export const movements = (query) =>
  StockMovement.find(query.ingredient ? { ingredient: query.ingredient } : {})
    .sort({ createdAt: -1 }).limit(200).populate('ingredient', 'name unit').populate('user', 'name');

export async function alerts() {
  const { expiryAlertDays } = await getConfig();
  const soon = new Date(Date.now() + expiryAlertDays * 86400000);
  const [lowStock, withExpiry] = await Promise.all([
    Ingredient.find({ $expr: { $lte: ['$stock', '$minStock'] } }).sort({ name: 1 }),
    Ingredient.find({ 'batches.expiry': { $lte: soon } }),
  ]);
  const expiring = withExpiry.flatMap((i) => i.batches
    .filter((b) => b.expiry && b.expiry <= soon)
    .map((b) => ({ ingredient: i.name, unit: i.unit, qty: b.qty, expiry: b.expiry, expired: b.expiry < new Date() })))
    .sort((a, b) => a.expiry - b.expiry);
  return { lowStock, expiring };
}
