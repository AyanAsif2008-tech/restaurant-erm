// Each report returns { title, columns, rows, summary }, which the screen, Excel and PDF all share.
import { Order, OrderItem, OrderStatusHistory, Payment, Ingredient, StockMovement, Expense } from './model.js';
import { getConfig } from '../settings/service.js';
import { range, dayKey, addDays } from '../../utils/dates.js';
import { round2, round3, sum } from '../../utils/money.js';

const column = (key, label, kind = 'text') => ({ key, label, kind });

export function periodKey(date, groupBy, timeZone) {
  const key = dayKey(date, timeZone);
  if (groupBy === 'month') return key.slice(0, 7);
  if (groupBy === 'week') return addDays(key, -((new Date(`${key}T00:00:00Z`).getUTCDay() + 6) % 7)); // Monday
  return key;
}

function group(list, keyOf) {
  const map = new Map();
  for (const item of list) {
    const key = keyOf(item);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(item);
  }
  return map;
}

/** Orders that count as income: fully paid and not cancelled. */
export const paidOrders = (filter) => Order.find({ paymentStatus: 'paid', status: { $ne: 'cancelled' }, paidAt: filter }).lean();

/** Loads everything profit depends on for a date filter, in one pass. */
export async function moneyRecords(filter) {
  const orders = await paidOrders(filter);
  const cancelled = await OrderStatusHistory.find({ status: 'cancelled', createdAt: filter }).distinct('order');
  const [items, lostItems, wastage, expenses, salaries] = await Promise.all([
    OrderItem.find({ order: { $in: orders.map((o) => o._id) } }).lean(),
    OrderItem.find({ order: { $in: cancelled } }).lean(), // cooked, then cancelled
    StockMovement.find({ type: 'wastage', createdAt: filter }).lean(),
    Expense.find({ date: filter }).lean(),
    Payment.find({ kind: 'salary', createdAt: filter }).lean(),
  ]);
  return { orders, items, lostItems, cancelled, wastage, expenses, salaries };
}

const ingredientCost = (items) => sum(items.flatMap((i) => i.stockUsed), (u) => u.qty * (u.unitCost ?? 0));

export function summarise({ orders, items, lostItems, wastage, expenses, salaries }) {
  const netSales = sum(orders, (o) => o.total - o.tax);
  const cogs = ingredientCost(items);
  const waste = round2(sum(wastage, (m) => -m.qty * m.unitCost) + ingredientCost(lostItems));
  const operating = sum(expenses, (e) => e.amount);
  const wages = sum(salaries, (p) => p.amount);
  return {
    orders: orders.length, netSales, taxCollected: sum(orders, (o) => o.tax), cogs, grossProfit: round2(netSales - cogs),
    wastage: waste, expenses: operating, salaries: wages, netProfit: round2(netSales - cogs - waste - operating - wages),
  };
}

export const profitAndLoss = async (filter) => summarise(await moneyRecords(filter));

const reports = {
  async sales({ filter }, { groupBy, timezone }) {
    const orders = await paidOrders(filter);
    const rows = [...group(orders, (o) => periodKey(o.paidAt, groupBy, timezone))].sort().map(([period, list]) => ({
      period, orders: list.length, discount: sum(list, (o) => o.discount + o.pointsDiscount), tax: sum(list, (o) => o.tax),
      total: sum(list, (o) => o.total), average: round2(sum(list, (o) => o.total) / list.length),
    }));
    return {
      title: 'Sales report',
      columns: [column('period', groupBy === 'week' ? 'Week starting' : groupBy === 'month' ? 'Month' : 'Date'), column('orders', 'Orders', 'number'), column('discount', 'Discounts', 'money'), column('tax', 'Tax', 'money'), column('total', 'Sales', 'money'), column('average', 'Average bill', 'money')],
      rows, summary: { Orders: orders.length, Sales: sum(orders, (o) => o.total) },
    };
  },
  async products({ filter }) {
    const orders = await paidOrders(filter);
    const items = await OrderItem.find({ order: { $in: orders.map((o) => o._id) } }).lean();
    const rows = [...group(items, (i) => i.name)].map(([product, list]) => {
      const revenue = sum(list, (i) => i.lineTotal);
      const cost = sum(list.flatMap((i) => i.stockUsed), (u) => u.qty * (u.unitCost ?? 0));
      return { product, sold: list.reduce((n, i) => n + i.qty, 0), revenue, cost, margin: round2(revenue - cost) };
    }).sort((a, b) => b.revenue - a.revenue);
    return {
      title: 'Product report',
      columns: [column('product', 'Product'), column('sold', 'Sold', 'number'), column('revenue', 'Revenue', 'money'), column('cost', 'Ingredient cost', 'money'), column('margin', 'Margin', 'money')],
      rows, summary: { 'Items sold': rows.reduce((n, r) => n + r.sold, 0), Revenue: sum(rows, (r) => r.revenue) },
    };
  },
  async inventory({ filter }) {
    const [ingredients, moves] = await Promise.all([Ingredient.find().sort({ name: 1 }).lean(), StockMovement.find({ createdAt: filter }).lean()]);
    const rows = ingredients.map((i) => {
      const mine = moves.filter((m) => String(m.ingredient) === String(i._id));
      const total = (types) => round3(Math.abs(mine.filter((m) => types.includes(m.type)).reduce((n, m) => n + m.qty, 0)));
      return { ingredient: i.name, unit: i.unit, received: total(['in', 'purchase']), used: total(['sale', 'return']), wasted: total(['wastage']), stock: i.stock, value: round2(Math.max(i.stock, 0) * i.costPerUnit) };
    });
    return {
      title: 'Inventory report',
      columns: [column('ingredient', 'Ingredient'), column('unit', 'Unit'), column('received', 'Received', 'number'), column('used', 'Used in sales', 'number'), column('wasted', 'Wasted', 'number'), column('stock', 'In stock now', 'number'), column('value', 'Stock value', 'money')],
      rows, summary: { Ingredients: rows.length, 'Stock value': sum(rows, (r) => r.value) },
    };
  },
  async expenses({ filter }, { timezone }) {
    const list = await Expense.find({ date: filter }).sort({ date: 1 }).lean();
    return {
      title: 'Expense report',
      columns: [column('date', 'Date'), column('category', 'Category'), column('description', 'Description'), column('method', 'Method'), column('amount', 'Amount', 'money')],
      rows: list.map((e) => ({ date: dayKey(e.date, timezone), category: e.category, description: e.description, method: e.method, amount: e.amount })),
      summary: { Entries: list.length, Total: sum(list, (e) => e.amount) },
    };
  },
  async financial({ filter }) {
    const p = await profitAndLoss(filter);
    const rows = [['Net sales (without tax)', p.netSales], ['Cost of ingredients sold', -p.cogs], ['Gross profit', p.grossProfit], ['Wastage', -p.wastage], ['Operating expenses', -p.expenses], ['Salaries paid', -p.salaries], ['Net profit', p.netProfit]]
      .map(([line, amount]) => ({ line, amount }));
    return { title: 'Profit and loss', columns: [column('line', 'Line'), column('amount', 'Amount', 'money')], rows, summary: { 'Tax collected': p.taxCollected, 'Net profit': p.netProfit } };
  },
};

export async function build(type, { from, to, groupBy }) {
  const { timezone, currency } = await getConfig();
  const period = range(from, to, timezone);
  const report = await reports[type](period, { groupBy, timezone });
  return { ...report, from: period.from, to: period.to, currency };
}
