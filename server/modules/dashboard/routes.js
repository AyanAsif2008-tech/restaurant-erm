import { Router } from 'express';
import * as c from './controller.js';
import { allow } from '../../middleware/permission.js';

const router = Router();
router.get('/', allow('dashboard:read'), c.overview);
export default router;
