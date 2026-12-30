import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name });
const opts = { timestamps: true };

const shiftSchema = new Schema({ name: { type: String, required: true, unique: true }, start: { type: String, required: true }, end: { type: String, required: true } }, opts);

const employeeSchema = new Schema({
  name: { type: String, required: true, trim: true },
  position: { type: String, required: true },
  phone: { type: String, required: true },
  email: String,
  salary: { type: Number, required: true, min: 0 },
  joinDate: { type: Date, required: true },
  shift: ref('Shift'),
  user: ref('User'),
  branch: ref('Branch'),
  active: { type: Boolean, default: true },
}, opts);

const attendanceSchema = new Schema({
  employee: { ...ref('Employee'), required: true },
  date: { type: String, required: true }, // YYYY-MM-DD in restaurant time
  status: { type: String, enum: ['on_duty', 'on_break', 'off_duty', 'absent', 'leave'], required: true },
  checkIn: Date, checkOut: Date,
}, opts);
attendanceSchema.index({ employee: 1, date: 1 }, { unique: true });
attendanceSchema.index({ date: 1 });

const leaveSchema = new Schema({
  employee: { ...ref('Employee'), required: true, index: true },
  from: { type: String, required: true }, to: { type: String, required: true },
  type: { type: String, enum: ['annual', 'sick', 'casual', 'unpaid'], required: true },
  reason: String,
  status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
}, opts);

export const Shift = model('Shift', shiftSchema, 'shifts');
export const Employee = model('Employee', employeeSchema, 'employees');
export const Attendance = model('Attendance', attendanceSchema, 'attendance');
export const Leave = model('Leave', leaveSchema, 'leaves');
