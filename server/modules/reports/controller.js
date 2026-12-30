import * as service from './service.js';
import * as v from './validation.js';
import { toExcel, toPdf } from './export.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { notFound, badRequest } from '../../utils/apiError.js';

const MIME = { xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', pdf: 'application/pdf' };

export const report = asyncHandler(async (req, res) => {
  const { type } = req.params;
  if (!v.TYPES.includes(type)) throw notFound('Report');
  const parsed = v.query.safeParse(req.query);
  if (!parsed.success) throw badRequest('Invalid report filters');
  const data = await service.build(type, parsed.data);
  const { format } = parsed.data;
  if (format === 'json') return res.json(data);
  res.set({ 'Content-Type': MIME[format], 'Content-Disposition': `attachment; filename="${type}-${data.from}-to-${data.to}.${format}"` });
  return format === 'xlsx' ? toExcel(data, res) : toPdf(data, res);
});
