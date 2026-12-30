import { Order, OrderStatusHistory, Payment, Employee, Attendance, Leave, Category } from './model.js';
import { getConfig } from '../settings/service.js';
import { paidOrders, moneyRecords, summarise } from '../reports/service.js';
import { alerts } from '../inventory/service.js';
import { dayKey, addDays, startOfDay } from '../../utils/dates.js';
import { round2, sum } from '../../utils/money.js';

const change = (now, before) => (before ? round2(((now - before) / before) * 100) : null);
const between = (from, to) => ({ $gte: from, $lt: to });

export async function overview({ chart }) {
  const { timezone } = await getConfig();
  const todayKey = dayKey(new Date(), timezone);
  const at = (key) => startOfDay(key, timezone);
  const tomorrow = at(addDays(todayKey, 1));
  const today = at(todayKey);
  const thirty = at(addDays(todayKey, -29));
  const sixty = at(addDays(todayKey, -59));
  const current = between(thirty, tomorrow);
  const previous = between(sixty, thirty);

  const counts = async (createdAt) => {
    const [total, completed, cancelled, paid] = await Promise.all([
      Order.countDocuments({ createdAt }),
      Order.countDocuments({ createdAt, status: 'completed' }),
      Order.countDocuments({ createdAt, status: 'cancelled' }),
      paidOrders(createdAt),
    ]);
    return { total, completed, cancelled, revenue: sum(paid, (o) => o.total - o.tax) };
  };
  const [now, before] = await Promise.all([counts(current), counts(previous)]);
  const stat = (key) => ({ value: now[key], change: change(now[key], before[key]) });

  // Revenue against operating cost (ingredients, wastage, expenses, salaries) per day.
  const days = chart === 'month' ? 30 : 7;
  const records = await moneyRecords(current);
  const keyOf = (date) => dayKey(date, timezone);
  const lostOn = new Map((await OrderStatusHistory.find({ status: 'cancelled', createdAt: current }).lean()).map((h) => [String(h.order), keyOf(h.createdAt)]));
  const series = Array.from({ length: days }, (_, i) => addDays(todayKey, i - days + 1)).map((key) => {
    const orders = records.orders.filter((o) => keyOf(o.paidAt) === key);
    const ids = new Set(orders.map((o) => String(o._id)));
    const p = summarise({
      orders,
      items: records.items.filter((x) => ids.has(String(x.order))),
      lostItems: records.lostItems.filter((x) => lostOn.get(String(x.order)) === key),
      wastage: records.wastage.filter((m) => keyOf(m.createdAt) === key),
      expenses: records.expenses.filter((e) => keyOf(e.date) === key),
      salaries: records.salaries.filter((x) => keyOf(x.createdAt) === key),
    });
    return { date: key, revenue: p.netSales, cost: round2(p.cogs + p.wastage + p.expenses + p.salaries) };
  });

  const pnl = summarise(records);
  const { items } = records;
  const totalQty = items.reduce((n, i) => n + i.qty, 0);
  const tally = (keyOf) => items.reduce((map, i) => map.set(keyOf(i), (map.get(keyOf(i)) ?? 0) + i.qty), new Map());

  const byProduct = [...tally((i) => i.name)].sort((a, b) => b[1] - a[1]).slice(0, 5);
  const trending = byProduct.map(([name, sold]) => {
    const item = items.find((i) => i.name === name);
    return { name, sold, image: item.image, price: item.unitPrice };
  });
  const categories = await Category.find().lean();
  const byCategory = [...tally((i) => String(i.category))].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id, sold]) => {
    const category = categories.find((c) => String(c._id) === id);
    return { name: category?.name ?? 'Other', image: category?.image, share: Math.round((sold / totalQty) * 100) };
  });

  // Today's till.
  const todayPaid = await paidOrders(between(today, tomorrow));
  const yesterdayPaid = await paidOrders(between(at(addDays(todayKey, -1)), today));
  const hour = new Intl.DateTimeFormat('en-GB', { timeZone: timezone, hour: '2-digit', hourCycle: 'h23' });
  const hours = todayPaid.reduce((map, o) => map.set(hour.format(o.createdAt), (map.get(hour.format(o.createdAt)) ?? 0) + 1), new Map());
  const payments = await Payment.find({ kind: 'sale', order: { $in: todayPaid.map((o) => o._id) } }).lean();
  const sales = sum(todayPaid, (o) => o.total);

  const employees = await Employee.find({ active: true }).select('_id').lean();
  const ids = employees.map((e) => e._id);
  const [attendance, leave, typeCounts, lowStock] = await Promise.all([
    Attendance.find({ date: todayKey, employee: { $in: ids } }).lean(),
    Leave.countDocuments({ status: 'approved', from: { $lte: todayKey }, to: { $gte: todayKey }, employee: { $in: ids } }),
    Order.aggregate([{ $match: { createdAt: current, status: { $ne: 'cancelled' } } }, { $group: { _id: '$type', count: { $sum: 1 } } }]),
    alerts(),
  ]);
  const staff = (status) => attendance.filter((a) => a.status === status).length;

  return {
    stats: { total: stat('total'), completed: stat('completed'), cancelled: stat('cancelled'), revenue: stat('revenue') },
    profit: { net: pnl.netProfit, expenses: pnl.expenses, cogs: pnl.cogs, salaries: pnl.salaries },
    series,
    trending,
    categories: byCategory,
    staff: { total: employees.length, onDuty: staff('on_duty'), onBreak: staff('on_break'), absent: staff('absent'), onLeave: leave },
    pos: {
      sales, change: change(sales, sum(yesterdayPaid, (o) => o.total)), bills: todayPaid.length,
      average: todayPaid.length ? round2(sales / todayPaid.length) : 0,
      peakHour: [...hours].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null,
      methods: ['cash', 'card', 'online'].map((method) => ({ method, amount: sum(payments.filter((p) => p.method === method), (p) => p.amount) })),
    },
    orderTypes: ['dine_in', 'delivery', 'takeaway'].map((type) => ({ type, count: typeCounts.find((t) => t._id === type)?.count ?? 0 })),
    lowStock: lowStock.lowStock.map((i) => ({ name: i.name, stock: i.stock, minStock: i.minStock, unit: i.unit })),
    expiring: lowStock.expiring.slice(0, 5),
  };
}
