import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const opts = { timestamps: true };

const customerSchema = new Schema({
  name: { type: String, required: true, trim: true },
  phone: { type: String, required: true, unique: true, trim: true },
  email: { type: String, lowercase: true, trim: true },
  passwordHash: { type: String, select: false }, // only for customers who signed up
  photo: String,
  tokenVersion: { type: Number, default: 0 },
  address: String,
  points: { type: Number, default: 0, min: 0 },
  feedback: [{ rating: { type: Number, min: 1, max: 5, required: true }, comment: String, createdAt: { type: Date, default: Date.now } }],
}, opts);

customerSchema.set('toJSON', { transform: (doc, out) => { delete out.passwordHash; delete out.tokenVersion; return out; } });

const loyaltySchema = new Schema({
  customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
  order: { type: Schema.Types.ObjectId, ref: 'Order' },
  type: { type: String, enum: ['earn', 'redeem', 'adjust', 'reverse'], required: true },
  points: { type: Number, required: true },
  note: String,
}, opts);

export const Customer = model('Customer', customerSchema, 'customers');
export const LoyaltyTransaction = model('LoyaltyTransaction', loyaltySchema, 'loyaltyTransactions');
