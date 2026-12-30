import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const opts = { timestamps: true };

const restaurantSchema = new Schema({
  name: { type: String, required: true, trim: true },
  address: String, phone: String, email: String, logo: String,
}, opts);

const branchSchema = new Schema({
  restaurant: { type: Schema.Types.ObjectId, ref: 'Restaurant', required: true },
  name: { type: String, required: true, unique: true, trim: true },
  address: String, phone: String,
  active: { type: Boolean, default: true },
}, opts);

const settingSchema = new Schema({
  key: { type: String, required: true, unique: true, default: 'main' },
  currency: { type: String, default: 'PKR' },
  timezone: { type: String, default: 'Asia/Karachi' },
  taxName: { type: String, default: 'GST' },
  taxRate: { type: Number, default: 16, min: 0, max: 100 },
  serviceChargeRate: { type: Number, default: 0, min: 0, max: 100 },
  deliveryFee: { type: Number, default: 150, min: 0 },
  maxDiscountPercent: { type: Number, default: 20, min: 0, max: 100 },
  invoicePrefix: { type: String, default: 'INV' },
  invoiceFooter: { type: String, default: 'Thank you for dining with us' },
  allowNegativeStock: { type: Boolean, default: false },
  loyaltySpendPerPoint: { type: Number, default: 100, min: 1 },
  loyaltyPointValue: { type: Number, default: 1, min: 0 },
  expiryAlertDays: { type: Number, default: 7, min: 1 },
}, opts);

const activityLogSchema = new Schema({
  user: { type: Schema.Types.ObjectId, ref: 'User' },
  userName: String,
  action: { type: String, required: true },
  entity: { type: String, required: true },
  entityId: Schema.Types.ObjectId,
}, opts);
activityLogSchema.index({ createdAt: -1 });

const notificationSchema = new Schema({
  type: { type: String, required: true },
  message: { type: String, required: true },
  ref: Schema.Types.ObjectId,
  audience: String, // permission needed to see it
  actor: Schema.Types.ObjectId, // nobody is alerted about their own action
  readBy: [Schema.Types.ObjectId],
}, opts);
notificationSchema.index({ createdAt: -1 });

const counterSchema = new Schema({ _id: String, value: { type: Number, default: 0 } });

const imageSchema = new Schema({ type: { type: String, required: true }, data: { type: Buffer, required: true } }, opts);

export const Image = model('Image', imageSchema, 'images');
export const Restaurant = model('Restaurant', restaurantSchema, 'restaurants');
export const Branch = model('Branch', branchSchema, 'branches');
export const Setting = model('Setting', settingSchema, 'settings');
export const ActivityLog = model('ActivityLog', activityLogSchema, 'activityLogs');
export const Notification = model('Notification', notificationSchema, 'notifications');
export const Counter = model('Counter', counterSchema, 'counters');
