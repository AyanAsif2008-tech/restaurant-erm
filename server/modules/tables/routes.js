import { Router } from 'express';
import * as c from './controller.js';
import * as v from './validation.js';
import { allow } from '../../middleware/permission.js';
import { validate } from '../../middleware/validate.js';

const router = Router();
const read = allow('tables:read');
const write = allow('tables:write');
const service = allow('reservations:write');

router.get('/', read, c.overview);
router.get('/waiters', read, c.waiters);
router.get('/reservations', read, c.reservations);
router.post('/reservations', service, validate(v.reservation), c.reserve);
router.patch('/reservations/:id', service, validate(v.reservationStatus), c.setReservation);
router.post('/', write, validate(v.table), c.tables.create);
router.put('/:id', write, validate(v.table.partial()), c.tables.update);
router.delete('/:id', write, c.tables.remove);
router.patch('/:id', service, validate(v.tableState), c.setState);
router.post('/:id/transfer', service, validate(v.transfer), c.transfer);
export default router;
