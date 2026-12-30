import mongoose from 'mongoose';
const { Schema, model } = mongoose;

export const EXPENSE_CATEGORIES = ['Rent', 'Utilities', 'Gas', 'Maintenance', 'Marketing', 'Supplies', 'Transport', 'Other'];

const expenseSchema = new Schema({
  category: { type: String, enum: EXPENSE_CATEGORIES, required: true },
  description: { type: String, required: true },
  amount: { type: Number, required: true, min: 0.01 },
  method: { type: String, enum: ['cash', 'card', 'online'], required: true },
  date: { type: Date, required: true, index: true },
  user: { type: Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true });

export const Expense = model('Expense', expenseSchema, 'expenses');
