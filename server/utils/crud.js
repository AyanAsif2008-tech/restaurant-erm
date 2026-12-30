// Shared create/read/update/delete logic, so each module only writes what is special about it.
import { notFound } from './apiError.js';
import { asyncHandler } from './asyncHandler.js';
import { logActivity } from './activity.js';

export const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function createService(Model, { search = ['name'], sort = { createdAt: -1 }, populate = [], label = Model.modelName } = {}) {
  return {
    async list(query = {}, extra = {}) {
      const page = Math.max(1, Number(query.page) || 1);
      const limit = Math.min(500, Math.max(1, Number(query.limit) || 100));
      const filter = { ...extra };
      if (query.search) filter.$or = search.map((field) => ({ [field]: new RegExp(escapeRegex(query.search), 'i') }));
      const [items, total] = await Promise.all([
        Model.find(filter).sort(sort).skip((page - 1) * limit).limit(limit).populate(populate),
        Model.countDocuments(filter),
      ]);
      return { items, total, page, limit };
    },
    async get(id) {
      const doc = await Model.findById(id).populate(populate);
      if (!doc) throw notFound(label);
      return doc;
    },
    create: (data) => Model.create(data),
    async update(id, data) {
      const doc = await Model.findById(id);
      if (!doc) throw notFound(label);
      doc.set(data);
      return doc.save();
    },
    async remove(id) {
      const doc = await Model.findByIdAndDelete(id);
      if (!doc) throw notFound(label);
      return doc;
    },
  };
}

export function createController(service, entity) {
  const log = (req, action, doc) => logActivity(req.user, action, entity, doc?._id);
  return {
    list: asyncHandler(async (req, res) => res.json(await service.list(req.query))),
    get: asyncHandler(async (req, res) => res.json(await service.get(req.params.id))),
    create: asyncHandler(async (req, res) => {
      const doc = await service.create(req.body, req.user);
      await log(req, 'create', doc);
      res.status(201).json(doc);
    }),
    update: asyncHandler(async (req, res) => {
      const doc = await service.update(req.params.id, req.body, req.user);
      await log(req, 'update', doc);
      res.json(doc);
    }),
    remove: asyncHandler(async (req, res) => {
      const doc = await service.remove(req.params.id, req.user);
      await log(req, 'delete', doc);
      res.json({ ok: true });
    }),
  };
}

/** Registers the five standard routes under `path`. */
export function crudRoutes(router, path, controller, { read, write, create, update }) {
  router.get(path, read, controller.list);
  router.get(`${path.replace(/\/$/, '')}/:id`, read, controller.get);
  router.post(path, write, create, controller.create);
  router.put(`${path.replace(/\/$/, '')}/:id`, write, update, controller.update);
  router.delete(`${path.replace(/\/$/, '')}/:id`, write, controller.remove);
}
