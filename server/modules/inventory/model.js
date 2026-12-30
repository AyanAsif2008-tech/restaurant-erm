import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const opts = { timestamps: true };

const ingredientSchema = new Schema({
  name: { type: String, required: true, unique: true, trim: true },
  unit: { type: String, required: true, enum: ['kg', 'g', 'l', 'ml', 'pcs'] },
  stock: { type: Number, default: 0 },
  minStock: { type: Number, default: 0, min: 0 },
  costPerUnit: { type: Number, default: 0, min: 0 },
  // Stock split by delivery, so the earliest expiry is used first.
  batches: [{ qty: Number, expiry: Date, receivedAt: { type: Date, default: Date.now } }],
}, opts);

const stockMovementSchema = new Schema({
  ingredient: { type: Schema.Types.ObjectId, ref: 'Ingredient', required: true },
  type: { type: String, required: true, enum: ['in', 'out', 'adjustment', 'wastage', 'sale', 'return', 'purchase'] },
  qty: { type: Number, required: true }, // positive adds stock, negative removes it
  balanceAfter: { type: Number, required: true },
  unitCost: { type: Number, default: 0 },
  reason: String,
  order: { type: Schema.Types.ObjectId, ref: 'Order' },
  purchase: { type: Schema.Types.ObjectId, ref: 'Purchase' },
  user: { type: Schema.Types.ObjectId, ref: 'User' },
}, opts);
stockMovementSchema.index({ ingredient: 1, createdAt: -1 });
stockMovementSchema.index({ type: 1, createdAt: -1 });

export const Ingredient = model('Ingredient', ingredientSchema, 'ingredients');
export const StockMovement = model('StockMovement', stockMovementSchema, 'stockMovements');
