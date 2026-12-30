import * as service from './service.js';
import * as v from './validation.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

export const overview = asyncHandler(async (req, res) => res.json(await service.overview(v.query.parse(req.query))));
