import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import * as c from './controller.js';
import * as v from './validation.js';
import { validate } from '../../middleware/validate.js';
import { authenticateAny } from '../../middleware/auth.js';

const router = Router();
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, limit: 20, skipSuccessfulRequests: true,
  message: { message: 'Too many attempts. Try again in 15 minutes' },
});

const signups = rateLimit({ windowMs: 60 * 60 * 1000, limit: 10, message: { message: 'Too many sign-ups from here. Try again in an hour' } });

router.post('/signup/staff', signups, validate(v.staffSignup), c.signUpStaff);
router.post('/signup/customer', signups, validate(v.customerSignup), c.signUpCustomer);
router.post('/login', limiter, validate(v.login), c.login);
router.get('/me', authenticateAny, c.me);
const uploads = rateLimit({ windowMs: 60 * 60 * 1000, limit: 30, message: { message: 'Too many uploads. Try again later' } });

router.post('/password', authenticateAny, limiter, validate(v.changePassword), c.changePassword);
router.put('/profile', authenticateAny, limiter, validate(v.profileInput), c.updateProfile);
router.post('/photo', authenticateAny, uploads, validate(v.upload), c.uploadPhoto);

export default router;
