import { ActivityLog, Notification } from '../modules/settings/model.js';

// Who gets an alert for activity on each kind of record. Anything else goes to whoever runs the settings.
const AUDIENCE = {
  user: 'users:manage', role: 'users:manage',
  order: 'orders:read', 'kitchen ticket': 'orders:read',
  table: 'tables:read', reservation: 'tables:read',
  customer: 'customers:read',
  product: 'menu:write', category: 'menu:write', recipe: 'menu:write',
  ingredient: 'inventory:read',
  supplier: 'suppliers:read', purchase: 'suppliers:read',
  employee: 'staff:read', shift: 'staff:read', attendance: 'staff:read', leave: 'staff:read',
  expense: 'finance:read', salary: 'staff:salary',
};

export async function logActivity(user, action, entity, entityId) {
  try {
    await ActivityLog.create({ user: user?._id, userName: user?.name, action, entity, entityId });
    if (action === 'login' || entity === 'profile') return;
    await Notification.create({
      type: 'activity', message: `${user?.name ?? 'Someone'}: ${action.replace(/_/g, ' ')} (${entity})`,
      ref: entityId, actor: user?._id, audience: AUDIENCE[entity] ?? 'settings:write',
    });
  } catch (error) {
    console.error('Activity log failed:', error.message);
  }
}
