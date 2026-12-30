import { Router } from 'express';
import * as c from './controller.js';
import { allow } from '../../middleware/permission.js';

const router = Router();
router.get('/:type', allow('reports:read'), c.report);
export default router;
