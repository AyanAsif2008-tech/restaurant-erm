// Sample data. Orders go through the real POS and kitchen services, then get back-dated.
import mongoose from 'mongoose';
import { Role, User } from '../modules/users/model.js';
import { Restaurant } from '../modules/settings/model.js';
import { Category, Product, Recipe } from '../modules/menu/model.js';
import { Table } from '../modules/tables/model.js';
import { Customer } from '../modules/customers/model.js';
import { Order } from '../modules/orders/model.js';
import { KitchenOrder } from '../modules/kitchen/model.js';
import { Ingredient } from '../modules/inventory/model.js';
import { Supplier } from '../modules/suppliers/model.js';
import { Shift, Employee, Attendance } from '../modules/employees/model.js';
import { recordMovement } from '../modules/inventory/service.js';
import { createOrder } from '../modules/pos/service.js';
import { advance } from '../modules/kitchen/service.js';
import { save as saveExpense } from '../modules/expenses/service.js';
import { today } from '../modules/employees/service.js';
import { hashPassword } from '../modules/users/service.js';
import { dayKey, addDays, startOfDay } from '../utils/dates.js';

const img = (name) => `/food/${name}.webp`;

export async function seedDemo({ admin, branch, password }) {
  if (await Product.exists({})) return console.log('Menu already has products, sample data skipped');
  await Restaurant.updateOne({}, { name: 'Zaiqa Kitchen', address: 'Shahbaz Commercial, Karachi', phone: '021 0000000' });

  const roles = Object.fromEntries((await Role.find()).map((r) => [r.key, r]));
  const people = [
    ['manager', 'Sana Qureshi'], ['cashier', 'Bilal Ahmed'], ['waiter', 'Hamza Ali'], ['chef', 'Imran Sheikh'],
    ['inventory_manager', 'Ayesha Khan'], ['accountant', 'Farah Siddiqui'],
  ];
  const users = {};
  const passwordHash = await hashPassword(password);
  for (const [key, name] of people) {
    const email = `${key.replace('_manager', '')}@restaurant.local`;
    users[key] = await User.create({ name, email, role: roles[key]._id, branch: branch._id, passwordHash });
    users[key].role = roles[key];
  }
  await admin.populate('role');

  // name, unit, opening stock, minimum, cost per unit
  const stock = {};
  for (const [name, unit, qty, min, cost] of [
    ['Beef', 'kg', 60, 8, 1400], ['Chicken', 'kg', 70, 10, 650], ['Fish fillet', 'kg', 40, 5, 1500], ['Basmati rice', 'kg', 50, 10, 360],
    ['Flour', 'kg', 60, 10, 140], ['Cheese', 'kg', 25, 4, 1700], ['Potatoes', 'kg', 90, 15, 90], ['Burger buns', 'pcs', 300, 50, 35],
    ['Tomato sauce', 'l', 30, 5, 420], ['Chickpeas', 'kg', 15, 3, 380], ['Cooking oil', 'l', 45, 8, 540], ['Cocoa', 'kg', 6, 1, 1900],
    ['Cream', 'l', 20, 3, 900], ['Lemons', 'pcs', 250, 40, 15], ['Cola can', 'pcs', 400, 48, 80], ['Mint', 'kg', 2, 2.5, 250],
  ]) {
    const item = await Ingredient.create({ name, unit, minStock: min });
    const perishable = ['Beef', 'Chicken', 'Fish fillet', 'Cream', 'Mint'].includes(name);
    await recordMovement(item._id, { type: 'in', qty, unitCost: cost, reason: 'Opening stock', expiry: perishable ? dayKey(new Date(Date.now() + (name === 'Cream' ? 5 : 20) * 86400000), 'Asia/Karachi') : '' }, admin);
    stock[name] = item._id;
  }

  const categories = {};
  for (const [sort, [name, image]] of [['Burgers', 'cheeseburger'], ['Pizza', 'margherita-pizza'], ['Mains', 'steak-frites'], ['Sides', 'fries'], ['Desserts', 'chocolate-cake'], ['Drinks', 'mint-lemonade']].entries()) {
    categories[name] = await Category.create({ name, image: img(image), sort });
  }

  const products = [];
  const menu = [
    ['Classic Cheeseburger', 'Burgers', 'cheeseburger', 850, 'Beef patty, cheddar and lettuce in a sesame bun', { Beef: 0.15, 'Burger buns': 1, Cheese: 0.03 }],
    ['Crispy Chicken Burger', 'Burgers', 'chicken-burger', 790, 'Fried chicken, cheese sauce and pickles', { Chicken: 0.18, 'Burger buns': 1, 'Cooking oil': 0.05 }],
    ['Margherita Pizza', 'Pizza', 'margherita-pizza', 1200, 'Tomato, mozzarella and basil', { Flour: 0.25, Cheese: 0.12, 'Tomato sauce': 0.1 }],
    ['Steak Frites', 'Mains', 'steak-frites', 2450, 'Grilled beef steak with herb butter and fries', { Beef: 0.3, Potatoes: 0.25 }],
    ['Fish and Chips', 'Mains', 'fish-and-chips', 1650, 'Battered fish, chips, peas and tartare', { 'Fish fillet': 0.2, Potatoes: 0.25, Flour: 0.05, 'Cooking oil': 0.08 }],
    ['Grilled Salmon', 'Mains', 'grilled-salmon', 2200, 'Seared fillet with chips', { 'Fish fillet': 0.22, Potatoes: 0.2 }],
    ['Chicken Biryani', 'Mains', 'chicken-biryani', 750, 'Basmati rice with spiced chicken and potato', { Chicken: 0.2, 'Basmati rice': 0.18, 'Cooking oil': 0.03 }],
    ['Creamy Carbonara', 'Mains', 'carbonara', 1150, 'Spaghetti, cream, cheese and smoked beef', { Flour: 0.12, Cream: 0.08, Cheese: 0.04 }],
    ['Gnocchi Pomodoro', 'Mains', 'gnocchi', 1100, 'Potato gnocchi, tomato and fresh cheese', { Potatoes: 0.2, Flour: 0.05, 'Tomato sauce': 0.12, Cheese: 0.05 }],
    ['French Fries', 'Sides', 'fries', 350, 'Salted and crisp', { Potatoes: 0.25, 'Cooking oil': 0.04 }],
    ['Loaded Potatoes', 'Sides', 'loaded-potatoes', 450, 'Roast potatoes with garlic and coriander', { Potatoes: 0.3, 'Cooking oil': 0.03 }],
    ['Hummus Bowl', 'Sides', 'hummus', 420, 'Chickpea dip with chilli and olive oil', { Chickpeas: 0.12, 'Cooking oil': 0.02 }],
    ['Falafel Wrap', 'Sides', 'falafel-wrap', 520, 'Falafel wrap served with fries', { Chickpeas: 0.12, Flour: 0.08, Potatoes: 0.15 }],
    ['Chocolate Cake', 'Desserts', 'chocolate-cake', 520, 'Layered dark chocolate slice', { Cocoa: 0.02, Flour: 0.06, Cream: 0.04 }],
    ['Tiramisu', 'Desserts', 'tiramisu', 620, 'Coffee soaked sponge and cream', { Cream: 0.08, Cocoa: 0.005 }],
    ['Cola', 'Drinks', 'cola', 150, 'Served over ice', { 'Cola can': 1 }],
    ['Mint Lemonade', 'Drinks', 'mint-lemonade', 290, 'Fresh lemon and mint', { Lemons: 2, Mint: 0.005 }],
    ['Fresh Lemonade', 'Drinks', 'lemonade', 260, 'Lemon, sugar and soda', { Lemons: 3 }],
  ];
  for (const [name, category, image, price, description, recipe] of menu) {
    const burger = category === 'Burgers';
    const product = await Product.create({
      name, category: categories[category]._id, image: img(image), price, description,
      addons: burger ? [{ name: 'Extra cheese', price: 120, ingredient: stock.Cheese, qty: 0.03 }] : [],
      variations: name === 'Margherita Pizza' ? [{ name: 'Medium', price: 1200 }, { name: 'Large', price: 1650 }] : [],
    });
    const items = Object.entries(recipe).map(([ingredient, qty]) => ({ ingredient: stock[ingredient], qty }));
    await Recipe.create({ product: product._id, items });
    if (name === 'Margherita Pizza') await Recipe.create({ product: product._id, variation: 'Large', items: items.map((i) => ({ ...i, qty: i.qty * 1.5 })) });
    products.push(product);
  }

  const tables = [];
  for (let n = 1; n <= 12; n += 1) tables.push(await Table.create({ name: `T${n}`, seats: [2, 4, 4, 6][n % 4], area: n <= 8 ? 'Main hall' : 'Terrace', branch: branch._id, waiter: null }));

  await Supplier.create([
    { name: 'Sindh Meat Supply', contact: 'Rashid', phone: '0300 0000001' },
    { name: 'Clifton Fresh Produce', contact: 'Nadia', phone: '0300 0000002' },
  ]);
  const customers = await Customer.create([
    { name: 'Ahmed Raza', phone: '0300 1111111', address: 'DHA Phase 6' },
    { name: 'Mehwish Tariq', phone: '0300 2222222', address: 'Clifton Block 5' },
    { name: 'Usman Javed', phone: '0300 3333333', address: 'Gulshan Block 13' },
  ]);

  const [day, night] = await Shift.create([{ name: 'Day', start: '11:00', end: '19:00' }, { name: 'Evening', start: '17:00', end: '01:00' }]);
  const salaries = { manager: 110000, cashier: 55000, waiter: 40000, chef: 85000, inventory_manager: 60000, accountant: 75000 };
  const date = await today();
  for (const [i, [key, name]] of people.entries()) {
    const employee = await Employee.create({ name, position: roles[key].name, phone: `0301 000000${i}`, salary: salaries[key], joinDate: '2026-01-15', shift: i % 2 ? night._id : day._id, user: users[key]._id, branch: branch._id });
    const status = i === 3 ? 'on_break' : i === 5 ? 'absent' : 'on_duty';
    await Attendance.create({ employee: employee._id, date, status, checkIn: status === 'absent' ? undefined : new Date() });
  }

  // A fixed pseudo random sequence, so every demo database looks the same.
  let seed = 7;
  const random = (n) => { seed = (seed * 16807) % 2147483647; return seed % n; };
  const todayStart = startOfDay(date, 'Asia/Karachi');
  const setDates = (model, filter, values) => model.collection.updateMany(filter, { $set: values });
  console.log('Creating sample orders, this takes a few minutes on Atlas...');

  for (let ago = 59; ago >= 0; ago -= 1) {
    const count = ago === 0 ? 8 : 3 + random(5);
    for (let n = 0; n < count; n += 1) {
      const type = ['dine_in', 'dine_in', 'takeaway', 'delivery'][random(4)];
      const lines = Array.from({ length: 1 + random(3) }, () => {
        const p = products[random(products.length)];
        return { product: String(p._id), qty: 1 + random(2), addons: [], variation: p.variations[0]?.name };
      });
      const customer = random(3) === 0 ? customers[random(3)] : null;
      const open = ago === 0 && n >= count - 3; // leave a few live tickets for the kitchen screen
      const data = {
        type, items: lines, discountPercent: 0, redeemPoints: 0, customer: customer?._id,
        table: type === 'dine_in' ? String(tables[n % tables.length]._id) : null,
        phone: '0300 4444444', deliveryAddress: type === 'delivery' ? 'Tariq Road, Karachi' : undefined,
      };
      const order = await createOrder(data, users.manager);
      const cancelled = !open && random(14) === 0;
      const { pay, cancel } = await import('../modules/orders/service.js');
      if (cancelled) await cancel(order._id, 'Customer changed their mind', users.manager);
      else if (!open) {
        const ticket = await KitchenOrder.findOne({ order: order._id });
        for (const status of ['preparing', 'ready', 'completed']) await advance(ticket._id, status, users.chef);
        await pay(order._id, { method: ['cash', 'cash', 'cash', 'card', 'online'][random(5)], amount: order.total }, users.cashier);
      }
      if (ago > 0) {
        const at = new Date(todayStart.getTime() - ago * 86400000 + (13 + random(9)) * 3600000 + random(60) * 60000);
        const ids = { order: order._id };
        const payments = await mongoose.model('Payment').find(ids);
        await setDates(Order, { _id: order._id }, { createdAt: at, ...(cancelled ? {} : { paidAt: at, completedAt: at }) });
        await setDates(KitchenOrder, ids, { createdAt: at, completedAt: at });
        for (const name of ['OrderItem', 'OrderStatusHistory', 'Payment', 'StockMovement', 'LoyaltyTransaction']) await setDates(mongoose.model(name), ids, { createdAt: at });
        await setDates(mongoose.model('Transaction'), { payment: { $in: payments.map((p) => p._id) } }, { date: at, createdAt: at });
      }
    }
    if (ago % 7 === 0) await saveExpense(null, { category: 'Utilities', description: 'Electricity and water', amount: 2500 + random(1500), method: 'online', date: addDays(date, -ago) }, admin);
  }
  // Mint starts below its minimum so the low stock alert has something real to show.
  await recordMovement(stock.Mint, { type: 'wastage', qty: 0.2, reason: 'Wilted' }, admin);
}
