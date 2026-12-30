import { Router } from 'express';
import * as c from './controller.js';
import * as v from './validation.js';
import { allow } from '../../middleware/permission.js';
import { validate } from '../../middleware/validate.js';
import { crudRoutes } from '../../utils/crud.js';

const router = Router();
const read = allow('staff:read');
const write = allow('staff:write');
const salary = allow('staff:salary');

router.get('/attendance', read, c.attendance);
router.post('/attendance', write, validate(v.attendance), c.mark);
router.get('/leaves', read, c.leaves);
router.post('/leaves', write, validate(v.leave), c.requestLeave);
router.patch('/leaves/:id', write, validate(v.leaveStatus), c.decideLeave);
router.get('/salaries', salary, c.salaries);
router.post('/profiles/:id/salary', salary, validate(v.salary), c.paySalary);
router.get('/profiles', read, c.list);
router.post('/profiles', write, validate(v.employee), c.employees.create);
router.put('/profiles/:id', write, validate(v.employee.partial()), c.employees.update);
router.delete('/profiles/:id', write, c.employees.remove);
crudRoutes(router, '/shifts', c.shifts, { read, write, create: validate(v.shift), update: validate(v.shift.partial()) });
export default router;
