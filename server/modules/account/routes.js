import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import * as c from './controller.js';
import * as v from './validation.js';
import { validate } from '../../middleware/validate.js';

const router = Router();
router.get('/', c.overview);
router.get('/settings', c.settings);
router.post('/feedback', validate(v.feedback), c.feedback);
const orders = rateLimit({ windowMs: 60 * 60 * 1000, limit: 15, skipFailedRequests: true, message: { message: 'Too many orders in an hour. Please call the restaurant' } });
router.post('/orders', orders, validate(v.order), c.order);
export default router;
