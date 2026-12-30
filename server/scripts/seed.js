// npm run seed            -> roles, permissions, restaurant and the first Super Admin
// npm run seed -- --demo  -> also sample menu, stock, tables, staff and 30 days of orders
import mongoose from 'mongoose';
import { connectDb } from '../config/db.js';
import '../config/env.js';
import { Permission, Role, User } from '../modules/users/model.js';
import { Branch } from '../modules/settings/model.js';
import { getConfig, getRestaurant } from '../modules/settings/service.js';
import { hashPassword } from '../modules/users/service.js';
import { PERMISSIONS, ROLES } from '../utils/permissions.js';
import { seedDemo } from './demo.js';

const email = process.env.SEED_ADMIN_EMAIL || 'admin@restaurant.local';
const password = process.env.SEED_ADMIN_PASSWORD;
if (!password || password.length < 8) throw new Error('Set SEED_ADMIN_PASSWORD (8 or more characters) in .env first');

await connectDb();
await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
// Collections must exist before they are written inside transactions or watched.
await Promise.all(Object.values(mongoose.models).map((m) => m.createCollection().catch((e) => { if (e.code !== 48) throw e; })));

for (const [key, label] of Object.entries(PERMISSIONS)) await Permission.updateOne({ key }, { label }, { upsert: true });
for (const [key, role] of Object.entries(ROLES)) {
  // $setOnInsert keeps permission changes you made in Settings.
  await Role.updateOne({ key }, { $setOnInsert: { name: role.name, permissions: role.permissions } }, { upsert: true });
}

const restaurant = await getRestaurant();
await getConfig();
const branch = (await Branch.findOne()) ?? (await Branch.create({ restaurant: restaurant._id, name: 'Main branch' }));

let admin = await User.findOne({ email });
if (!admin) {
  const role = await Role.findOne({ key: 'super_admin' });
  admin = await User.create({ name: 'Super Admin', email, role: role._id, branch: branch._id, passwordHash: await hashPassword(password) });
  console.log(`Created Super Admin ${email}`);
}

if (process.argv.includes('--demo')) await seedDemo({ admin, branch, password });

console.log('Seed finished');
await mongoose.disconnect();
