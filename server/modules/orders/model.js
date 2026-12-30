import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const opts = { timestamps: true };
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name });
const money = { type: Number, default: 0, min: 0 };

export const ORDER_STATUS = ['pending', 'preparing', 'ready', 'completed', 'cancelled'];
export const METHODS = ['cash', 'card', 'online'];

const orderSchema = new Schema({
  orderNo: { type: String, required: true, unique: true },
  invoiceNo: { type: String, required: true, unique: true },
  type: { type: String, enum: ['dine_in', 'takeaway', 'delivery'], required: true },
  status: { type: String, enum: ORDER_STATUS, default: 'pending' },
  paymentStatus: { type: String, enum: ['unpaid', 'partial', 'paid', 'refunded'], default: 'unpaid' },
  table: ref('Table'), waiter: ref('User'), customer: ref('Customer'), branch: ref('Branch'), createdBy: ref('User'),
  tableName: String, customerName: String, phone: String, deliveryAddress: String, notes: String,
  subtotal: money, discountPercent: money, discount: money, pointsRedeemed: money, pointsDiscount: money,
  taxRate: money, tax: money, serviceCharge: money, deliveryFee: money, total: money, paid: money,
  paidAt: Date, completedAt: Date, cancelReason: String,
}, { ...opts, optimisticConcurrency: true });
orderSchema.index({ createdAt: -1 });
orderSchema.index({ status: 1, createdAt: -1 });
orderSchema.index({ paymentStatus: 1, paidAt: -1 });
orderSchema.index({ customer: 1 });
orderSchema.virtual('items', { ref: 'OrderItem', localField: '_id', foreignField: 'order' });
orderSchema.set('toJSON', { virtuals: true });

// Name, price and ingredient usage are copied so old invoices never change.
const orderItemSchema = new Schema({
  order: { ...ref('Order'), required: true, index: true },
  product: { ...ref('Product'), required: true },
  category: ref('Category'),
  name: { type: String, required: true },
  image: String, variation: String, notes: String,
  addons: [{ name: String, price: Number }],
  qty: { type: Number, required: true, min: 1 },
  unitPrice: money, lineTotal: money,
  stockUsed: [{ ingredient: ref('Ingredient'), qty: Number, unitCost: Number }],
}, opts);

const historySchema = new Schema({
  order: { ...ref('Order'), required: true, index: true },
  status: { type: String, required: true },
  note: String,
  user: ref('User'),
}, opts);

const paymentSchema = new Schema({
  kind: { type: String, enum: ['sale', 'refund', 'supplier', 'salary', 'expense'], required: true },
  method: { type: String, enum: METHODS, required: true },
  amount: { type: Number, required: true, min: 0 },
  reference: String, period: String,
  order: ref('Order'), purchase: ref('Purchase'), employee: ref('Employee'), expense: ref('Expense'),
  user: ref('User'),
}, opts);
paymentSchema.index({ kind: 1, createdAt: -1 });
paymentSchema.index({ employee: 1, period: 1 }, { unique: true, partialFilterExpression: { kind: 'salary' } });

// The cash book: one line for every time money moves in or out.
const transactionSchema = new Schema({
  direction: { type: String, enum: ['in', 'out'], required: true },
  category: { type: String, required: true },
  amount: { type: Number, required: true, min: 0 },
  method: String, description: String,
  payment: ref('Payment'),
  date: { type: Date, default: Date.now, index: true },
}, opts);

export const Order = model('Order', orderSchema, 'orders');
export const OrderItem = model('OrderItem', orderItemSchema, 'orderItems');
export const OrderStatusHistory = model('OrderStatusHistory', historySchema, 'orderStatusHistory');
export const Payment = model('Payment', paymentSchema, 'payments');
export const Transaction = model('Transaction', transactionSchema, 'transactions');
