import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name });

const kitchenOrderSchema = new Schema({
  order: { ...ref('Order'), required: true, index: true },
  orderItems: [ref('OrderItem')],
  branch: ref('Branch'),
  orderNo: String, type: String, tableName: String, notes: String,
  status: { type: String, enum: ['pending', 'preparing', 'ready', 'completed', 'cancelled'], default: 'pending' },
  items: [{ name: String, image: String, qty: Number, variation: String, addons: [String], notes: String }],
  startedAt: Date, readyAt: Date, completedAt: Date,
}, { timestamps: true });
kitchenOrderSchema.index({ status: 1, createdAt: 1 });

export const KitchenOrder = model('KitchenOrder', kitchenOrderSchema, 'kitchenOrders');
