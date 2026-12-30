import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { env } from './config/env.js';
import { connectDb } from './config/db.js';
import { authenticate, authenticateCustomer } from './middleware/auth.js';
import { errorHandler } from './middleware/error.js';
import { notFound } from './utils/apiError.js';
import auth from './modules/auth/routes.js';
import dashboard from './modules/dashboard/routes.js';
import users from './modules/users/routes.js';
import menu from './modules/menu/routes.js';
import orders from './modules/orders/routes.js';
import pos from './modules/pos/routes.js';
import tables from './modules/tables/routes.js';
import kitchen from './modules/kitchen/routes.js';
import inventory from './modules/inventory/routes.js';
import suppliers from './modules/suppliers/routes.js';
import customers from './modules/customers/routes.js';
import employees from './modules/employees/routes.js';
import expenses from './modules/expenses/routes.js';
import reports from './modules/reports/routes.js';
import settings from './modules/settings/routes.js';
import account from './modules/account/routes.js';
import { image as showImage } from './modules/settings/controller.js';

export const app = express();
app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: env.clientOrigin.split(',') }));
app.use(express.json({ limit: '1mb' }));

app.use('/api', async (req, res, next) => {
  try { await connectDb(); next(); } catch (error) { next(error); }
});

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', auth);
app.use('/api/account', authenticateCustomer, account); // signed-in customers only
// Photos are public so that <img> tags can load them.
app.get('/api/images/:id', showImage);

const modules = { dashboard, users, menu, orders, pos, tables, kitchen, inventory, suppliers, customers, employees, expenses, reports, settings };
for (const [name, router] of Object.entries(modules)) app.use(`/api/${name}`, authenticate, router);

app.use('/api', (req, res, next) => next(notFound('Endpoint')));
app.use(errorHandler);
