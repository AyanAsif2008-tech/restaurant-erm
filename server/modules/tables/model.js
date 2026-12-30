import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name });
const opts = { timestamps: true };

const tableSchema = new Schema({
  name: { type: String, required: true, unique: true, trim: true },
  seats: { type: Number, required: true, min: 1 },
  area: { type: String, default: 'Main hall' },
  status: { type: String, enum: ['available', 'occupied', 'cleaning'], default: 'available' },
  waiter: ref('User'),
  currentOrder: ref('Order'),
  branch: ref('Branch'),
}, opts);

const reservationSchema = new Schema({
  table: { ...ref('Table'), required: true },
  customerName: { type: String, required: true },
  phone: { type: String, required: true },
  guests: { type: Number, required: true, min: 1 },
  from: { type: Date, required: true },
  to: { type: Date, required: true },
  status: { type: String, enum: ['booked', 'seated', 'completed', 'cancelled', 'no_show'], default: 'booked' },
}, opts);
reservationSchema.index({ table: 1, from: 1 });

export const Table = model('Table', tableSchema, 'tables');
export const Reservation = model('Reservation', reservationSchema, 'reservations');
