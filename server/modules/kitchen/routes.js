import { Router } from 'express';
import * as c from './controller.js';
import * as v from './validation.js';
import { allow } from '../../middleware/permission.js';
import { validate } from '../../middleware/validate.js';

const router = Router();
router.get('/', allow('kitchen:read'), c.board);
router.patch('/:id', allow('kitchen:write'), validate(v.status), c.advance);
export default router;
