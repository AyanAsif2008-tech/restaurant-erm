import { Server } from 'socket.io';
import mongoose from 'mongoose';
import { connectDb } from '../config/db.js';
import { userFromToken } from '../middleware/auth.js';
import { can } from '../utils/permissions.js';

// MongoDB change streams drive the live updates. Every server instance watches the
// database itself, so updates arrive even when Vercel runs several instances.
const TOPICS = {
  kitchenOrders: ['kitchen', 'kitchen:read'],
  orders: ['orders', 'orders:read'],
  tables: ['tables', 'tables:read'],
  reservations: ['tables', 'tables:read'],
  notifications: ['notifications', null], // only says "something changed"
};

let stream = null;

function watchDatabase(io) {
  if (stream) return;
  stream = mongoose.connection.db.watch([{ $match: { 'ns.coll': { $in: Object.keys(TOPICS) } } }]);
  stream.on('change', (change) => {
    const [topic] = TOPICS[change.ns.coll];
    io.to(topic).emit('changed', { topic, operation: change.operationType });
  });
  stream.on('error', (error) => {
    console.error('Change stream stopped:', error.message);
    stream = null;
    io.disconnectSockets(true); // clients reconnect, which starts a new stream
  });
}

export function attachSockets(httpServer) {
  const io = new Server(httpServer, { path: '/api/socket.io', transports: ['websocket'] });

  io.use(async (socket, next) => {
    try {
      await connectDb();
      socket.data.user = await userFromToken(socket.handshake.auth?.token);
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const { permissions } = socket.data.user.role;
    for (const [topic, permission] of Object.values(TOPICS)) {
      if (!permission || can(permissions, permission)) socket.join(topic);
    }
    watchDatabase(io);
  });

  return io;
}
