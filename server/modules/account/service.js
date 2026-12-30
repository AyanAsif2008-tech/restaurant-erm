// Everything here is limited to the signed-in customer's own records.
import { Order, Product, LoyaltyTransaction, Branch } from './model.js';
import { createOrder } from '../pos/service.js';
import { badRequest } from '../../utils/apiError.js';
import { getConfig, getRestaurant } from '../settings/service.js';

export async function settings() {
  const [{ name, logo, address, phone }, config] = await Promise.all([getRestaurant(), getConfig()]);
  const { currency, timezone, loyaltySpendPerPoint, loyaltyPointValue, taxName, taxRate, deliveryFee } = config;
  return { restaurant: { name, logo, address, phone }, config: { currency, timezone, loyaltySpendPerPoint, loyaltyPointValue, taxName, taxRate, deliveryFee } };
}

export async function overview(customer) {
  const [orders, loyalty, menu] = await Promise.all([
    Order.find({ customer: customer._id }).sort({ createdAt: -1 }).limit(20).select('orderNo type createdAt status paymentStatus total')
      .populate('items', 'order name qty image'),
    LoyaltyTransaction.find({ customer: customer._id }).sort({ createdAt: -1 }).limit(10).select('type points createdAt'),
    Product.find({ available: true }).sort({ name: 1 }).select('name description image price variations.name variations.price addons.name addons.price'),
  ]);
  return { name: customer.name, phone: customer.phone, points: customer.points, feedback: customer.feedback.slice(-5).reverse(), orders, loyalty, menu };
}

export async function addFeedback(customer, data) {
  customer.feedback.push(data);
  await customer.save();
}

export async function placeOrder(customer, data) {
  const waiting = await Order.countDocuments({ customer: customer._id, status: { $in: ['pending', 'preparing', 'ready'] } });
  if (waiting >= 3) throw badRequest('You already have 3 orders in progress. Please wait for one to finish');
  const branch = await Branch.findOne();
  // The order goes through the same pricing, stock and kitchen steps as the till. It is paid on pickup or delivery.
  const actor = { name: customer.name, role: { key: 'customer', permissions: [] }, branch: branch?._id };
  const input = { ...data, table: null, customer: String(customer._id), phone: customer.phone, discountPercent: 0, redeemPoints: 0 };
  try {
    return await createOrder(input, actor);
  } catch (error) {
    // Do not show stock levels to customers.
    if (error.message.startsWith('Not enough ')) throw badRequest('Sorry, one of these dishes has just run out');
    throw error;
  }
}
