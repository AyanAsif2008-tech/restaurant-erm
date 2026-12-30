import { Restaurant, Branch, Setting, ActivityLog, Notification, Counter, Image } from './model.js';
import { createService } from '../../utils/crud.js';
import { badRequest } from '../../utils/apiError.js';

export async function getConfig(session) {
  return (await Setting.findOne({ key: 'main' }).session(session ?? null))
    ?? (await Setting.create({ key: 'main' }));
}

export const getRestaurant = async () => (await Restaurant.findOne()) ?? Restaurant.create({ name: 'My Restaurant' });

export async function getAll() {
  const [restaurant, config] = await Promise.all([getRestaurant(), getConfig()]);
  return { restaurant, config };
}

export async function saveRestaurant(data) {
  const restaurant = await getRestaurant();
  restaurant.set(data);
  return restaurant.save();
}

export async function saveConfig(data) {
  const config = await getConfig();
  config.set(data);
  return config.save();
}

const branchCrud = createService(Branch, { sort: { name: 1 } });
export const branches = {
  ...branchCrud,
  create: async (data) => Branch.create({ ...data, restaurant: (await getRestaurant())._id }),
  async remove(id) {
    if ((await Branch.countDocuments()) <= 1) throw badRequest('Keep at least one branch');
    return branchCrud.remove(id);
  },
};

export async function saveImage(dataUrl) {
  const [, type, base64] = dataUrl.match(/^data:(image\/(?:png|jpeg|webp));base64,(.+)$/);
  const image = await Image.create({ type, data: Buffer.from(base64, 'base64') });
  return `/api/images/${image._id}`;
}

export const findImage = (id) => Image.findById(id);

export async function nextNumber(name, session) {
  const counter = await Counter.findByIdAndUpdate(name, { $inc: { value: 1 } }, { returnDocument: 'after', upsert: true, session });
  return counter.value;
}

export const listActivity = () => ActivityLog.find().sort({ createdAt: -1 }).limit(100);
// Each person has their own unread list, limited to what their role may see.
function unreadFor(user) {
  const { permissions } = user.role;
  const all = permissions.includes('*');
  return {
    readBy: { $ne: user._id }, actor: { $ne: user._id }, createdAt: { $gte: user.createdAt },
    ...(!all && { $or: [{ audience: { $in: permissions } }, ...(permissions.includes('inventory:read') ? [{ audience: null }] : [])] }),
  };
}
export const listNotifications = (user) => Notification.find(unreadFor(user)).sort({ createdAt: -1 }).limit(30).select('type message createdAt');
export const markNotificationsRead = (user) => Notification.updateMany(unreadFor(user), { $addToSet: { readBy: user._id } });
