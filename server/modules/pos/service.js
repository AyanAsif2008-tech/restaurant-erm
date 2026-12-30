// Creating an order: price it on the server, deduct recipe stock, send a kitchen ticket.
import { Order, OrderItem, OrderStatusHistory, KitchenOrder } from './model.js';
import { Product, Recipe } from '../menu/model.js';
import { Table } from '../tables/model.js';
import { Customer } from '../customers/model.js';
import { getConfig, nextNumber } from '../settings/service.js';
import { changeStock } from '../inventory/service.js';
import { changePoints } from '../customers/service.js';
import { addPayment, markPaid } from '../orders/service.js';
import { inTransaction } from '../../utils/transaction.js';
import { ApiError, badRequest, notFound } from '../../utils/apiError.js';
import { can } from '../../utils/permissions.js';
import { round2, round3, sum } from '../../utils/money.js';

/** Prices come from the database, never from the browser. */
async function buildItems(lines, session) {
  const items = [];
  for (const line of lines) {
    const product = await Product.findById(line.product).session(session);
    if (!product) throw notFound('Product');
    if (!product.available) throw badRequest(`${product.name} is not available right now`);
    const variation = product.variations.find((v) => v.name === line.variation);
    if (product.variations.length && !variation) throw badRequest(`Choose a size for ${product.name}`);
    const addons = line.addons.map((name) => {
      const addon = product.addons.find((a) => a.name === name);
      if (!addon) throw badRequest(`Unknown add-on ${name}`);
      return addon;
    });
    const unitPrice = round2((variation?.price ?? product.price) + sum(addons, (a) => a.price));

    const recipe = (variation && (await Recipe.findOne({ product: product._id, variation: variation.name }).session(session)))
      || (await Recipe.findOne({ product: product._id, variation: '' }).session(session));
    const usage = new Map();
    const use = (ingredient, amount) => ingredient && amount > 0 && usage.set(String(ingredient), round3((usage.get(String(ingredient)) ?? 0) + amount * line.qty));
    recipe?.items.forEach((r) => use(r.ingredient, r.qty));
    addons.forEach((a) => use(a.ingredient, a.qty));

    items.push({
      product: product._id, category: product.category, name: product.name, image: product.image,
      variation: variation?.name, notes: line.notes, addons: addons.map((a) => ({ name: a.name, price: a.price })),
      qty: line.qty, unitPrice, lineTotal: round2(unitPrice * line.qty),
      stockUsed: [...usage].map(([ingredient, amount]) => ({ ingredient, qty: amount })),
    });
  }
  return items;
}

export function calculateTotals(subtotal, { discountPercent, pointsDiscount, type }, config) {
  const discount = round2(subtotal * discountPercent / 100);
  const afterDiscount = round2(subtotal - discount);
  const points = Math.min(round2(pointsDiscount), afterDiscount);
  const taxable = round2(afterDiscount - points);
  const tax = round2(taxable * config.taxRate / 100);
  const serviceCharge = type === 'dine_in' ? round2(taxable * config.serviceChargeRate / 100) : 0;
  const deliveryFee = type === 'delivery' ? config.deliveryFee : 0;
  return { subtotal, discount, pointsDiscount: points, taxRate: config.taxRate, tax, serviceCharge, deliveryFee, total: round2(taxable + tax + serviceCharge + deliveryFee) };
}

/** Deducts stock, stores the items and opens a kitchen ticket for them. */
async function sendToKitchen(order, items, user, config, session) {
  for (const item of items) {
    for (const used of item.stockUsed) {
      const { cost } = await changeStock({ ingredientId: used.ingredient, delta: -used.qty, type: 'sale', session, user, order: order._id, reason: order.orderNo, allowNegative: config.allowNegativeStock });
      used.unitCost = cost;
    }
  }
  const saved = await OrderItem.create(items.map((i) => ({ ...i, order: order._id })), { session, ordered: true });
  await KitchenOrder.create([{
    order: order._id, orderNo: order.orderNo, type: order.type, tableName: order.tableName, branch: order.branch,
    orderItems: saved.map((i) => i._id), notes: order.notes,
    items: saved.map((i) => ({ name: i.name, image: i.image, qty: i.qty, variation: i.variation, addons: i.addons.map((a) => a.name), notes: i.notes })),
  }], { session });
}

// Waiters serve tables. Takeaway and delivery orders belong to the cashier.
function assertOrderType(type, user) {
  if (user.role.key === 'waiter' && type !== 'dine_in') throw new ApiError(403, 'Waiters can only take dine-in orders. Ask the cashier');
}

export function createOrder(data, user) {
  assertOrderType(data.type, user);
  if (data.payment && !can(user.role.permissions, 'payments:write')) throw new ApiError(403, 'Your role cannot collect payments');
  return inTransaction(async (session) => {
    const config = await getConfig(session);
    if (data.discountPercent > config.maxDiscountPercent && !can(user.role.permissions, 'settings:write')) throw new ApiError(403, `Discounts above ${config.maxDiscountPercent}% need a manager`);

    let table = null;
    if (data.type === 'dine_in') {
      table = await Table.findById(data.table).session(session);
      if (!table) throw notFound('Table');
      if (table.currentOrder) throw badRequest(`${table.name} already has an open order`);
    }
    const customer = data.customer ? await Customer.findById(data.customer).session(session) : null;
    if (data.customer && !customer) throw notFound('Customer');
    if (data.redeemPoints && (!customer || data.redeemPoints > customer.points)) throw badRequest('Not enough loyalty points');

    const items = await buildItems(data.items, session);
    const subtotal = sum(items, (i) => i.lineTotal);
    const totals = calculateTotals(subtotal, { ...data, pointsDiscount: data.redeemPoints * config.loyaltyPointValue }, config);
    // Only take as many points as the bill can use.
    const pointsRedeemed = config.loyaltyPointValue ? Math.ceil(totals.pointsDiscount / config.loyaltyPointValue) : 0;

    const number = await nextNumber('order', session);
    const order = new Order({
      ...totals, pointsRedeemed, discountPercent: data.discountPercent,
      orderNo: `ORD-${1000 + number}`,
      invoiceNo: `${config.invoicePrefix}-${String(number).padStart(6, '0')}`,
      type: data.type, table: table?._id, tableName: table?.name, waiter: table?.waiter || (user.role.key === 'waiter' ? user._id : undefined),
      customer: customer?._id, customerName: customer?.name ?? data.customerName, phone: data.phone || customer?.phone,
      deliveryAddress: data.deliveryAddress, notes: data.notes, branch: user.branch, createdBy: user._id,
    });
    if (pointsRedeemed) await changePoints({ customerId: customer._id, points: -pointsRedeemed, type: 'redeem', order: order._id, session });

    await order.save({ session });
    await sendToKitchen(order, items, user, config, session);
    await OrderStatusHistory.create([{ order: order._id, status: 'pending', note: 'Order placed', user: user._id }], { session });
    if (data.payment) await addPayment(order, data.payment, user, session);
    else if (order.total === 0) await markPaid(order, session);
    await order.save({ session });
    if (table) await Table.updateOne({ _id: table._id }, { status: 'occupied', currentOrder: order._id }, { session });
    return order;
  });
}

/** Adds a second round to an open, unpaid order. */
export function addItems(orderId, lines, user) {
  return inTransaction(async (session) => {
    const config = await getConfig(session);
    const order = await Order.findById(orderId).session(session);
    if (!order) throw notFound('Order');
    assertOrderType(order.type, user);
    if (order.status === 'cancelled' || order.paymentStatus === 'paid') throw badRequest('Start a new order: this one is closed');
    const items = await buildItems(lines, session);
    const totals = calculateTotals(sum([{ v: order.subtotal }, ...items.map((i) => ({ v: i.lineTotal }))], (x) => x.v), { discountPercent: order.discountPercent, pointsDiscount: order.pointsDiscount, type: order.type }, config);
    order.set(totals);
    order.status = 'pending';
    order.completedAt = undefined;
    if (order.paid > 0) order.paymentStatus = 'partial';
    await order.save({ session });
    await sendToKitchen(order, items, user, config, session);
    await OrderStatusHistory.create([{ order: order._id, status: 'pending', note: 'Items added', user: user._id }], { session });
    return order;
  });
}

export const quoteConfig = () => getConfig();
