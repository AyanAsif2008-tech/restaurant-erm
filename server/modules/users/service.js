import bcrypt from 'bcryptjs';
import { User, Role } from './model.js';
import { sendMail } from '../../utils/mail.js';
import { mail } from '../../config/env.js';
import { createService } from '../../utils/crud.js';
import { ApiError, badRequest, notFound } from '../../utils/apiError.js';

const crud = createService(User, { search: ['name', 'email'], populate: 'role', label: 'User' });
const appUrl = mail.appUrl;
export const hashPassword = (password) => bcrypt.hash(password, 12);

async function assertMayAssign(actor, roleId, target) {
  const role = roleId ? await Role.findById(roleId) : null;
  if (roleId && !role) throw badRequest('Unknown role');
  const touchesAdmin = role?.key === 'super_admin' || target?.role?.key === 'super_admin';
  if (touchesAdmin && actor.role.key !== 'super_admin') throw new ApiError(403, 'Only a Super Admin can manage Super Admin accounts');
}

export const users = {
  ...crud,
  async create({ password, ...data }, actor) {
    await assertMayAssign(actor, data.role);
    return User.create({ ...data, branch: actor.branch, passwordHash: await hashPassword(password) });
  },
  async update(id, { password, ...data }, actor) {
    const user = await User.findById(id).populate('role');
    if (!user) throw notFound('User');
    await assertMayAssign(actor, data.role, user);
    const self = String(user._id) === String(actor._id);
    if (self && (data.active === false || (data.role && data.role !== String(user.role._id)))) throw badRequest('You cannot disable or change the role of your own account');
    if (password || data.active === false) user.tokenVersion += 1;
    if (password) user.passwordHash = await hashPassword(password);
    const approving = user.pending && data.active === true;
    user.set(data);
    if (data.active) user.pending = false;
    await user.save();
    if (!approving) return user;
    const failed = await sendMail({
      to: user.email, replyTo: actor.email, subject: 'Your account is approved',
      text: `Hello ${user.name},\n\n${actor.name} has approved your staff account. You can now sign in with your email and password.${appUrl ? `\n\n${appUrl.replace(/\/$/, '')}/login` : ''}\n`,
    });
    return { ...user.toJSON(), notice: failed ? `Approved, but no email was sent: ${failed}` : `Approval email sent to ${user.email}` };
  },
  async remove(id, actor) {
    if (String(id) === String(actor._id)) throw badRequest('You cannot delete your own account');
    const user = await User.findById(id).populate('role');
    if (!user) throw notFound('User');
    await assertMayAssign(actor, null, user);
    await user.deleteOne();
    return user;
  },
};

export const listRoles = () => Role.find().sort({ createdAt: 1 });

export async function setRolePermissions(id, permissions) {
  const role = await Role.findById(id);
  if (!role) throw notFound('Role');
  if (role.key === 'super_admin') throw badRequest('Super Admin always has every permission');
  role.permissions = permissions;
  return role.save();
}
