import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name });
const opts = { timestamps: true };

const supplierSchema = new Schema({
  name: { type: String, required: true, unique: true, trim: true },
  contact: String, phone: { type: String, required: true }, email: String, address: String,
}, opts);

const purchaseSchema = new Schema({
  poNo: { type: String, required: true, unique: true },
  supplier: { ...ref('Supplier'), required: true, index: true },
  status: { type: String, enum: ['ordered', 'partial', 'received', 'cancelled'], default: 'ordered' },
  items: [{
    ingredient: { ...ref('Ingredient'), required: true },
    name: String, unit: String,
    qty: { type: Number, required: true, min: 0 },
    unitCost: { type: Number, required: true, min: 0 },
    received: { type: Number, default: 0, min: 0 },
  }],
  total: { type: Number, required: true },
  receivedValue: { type: Number, default: 0 }, // what we owe for
  paid: { type: Number, default: 0 },
  notes: String,
  createdBy: ref('User'),
}, { ...opts, optimisticConcurrency: true });

export const Supplier = model('Supplier', supplierSchema, 'suppliers');
export const Purchase = model('Purchase', purchaseSchema, 'purchases');
