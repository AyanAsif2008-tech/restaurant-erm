import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const opts = { timestamps: true };

const permissionSchema = new Schema({
  key: { type: String, required: true, unique: true },
  label: { type: String, required: true },
}, opts);

const roleSchema = new Schema({
  key: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  permissions: [{ type: String }],
}, opts);

const userSchema = new Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: Schema.Types.ObjectId, ref: 'Role', required: true, index: true },
  branch: { type: Schema.Types.ObjectId, ref: 'Branch' },
  active: { type: Boolean, default: true },
  photo: String,
  phone: String,
  pending: { type: Boolean, default: false }, // signed up, waiting for approval
  tokenVersion: { type: Number, default: 0 }, // bumping this signs the user out everywhere
}, opts);
userSchema.set('toJSON', { transform: (doc, out) => { delete out.passwordHash; delete out.tokenVersion; return out; } });

export const Permission = model('Permission', permissionSchema, 'permissions');
export const Role = model('Role', roleSchema, 'roles');
export const User = model('User', userSchema, 'users');
