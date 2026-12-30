import { io } from 'socket.io-client';
import { token } from './api.js';

export const socket = io({
  path: '/api/socket.io',
  transports: ['websocket'], // Vercel does not support long polling
  autoConnect: false,
  auth: (send) => send({ token: token.get() }),
});

// The server closes sockets when a Vercel function reaches its time limit: connect again.
socket.on('disconnect', (reason) => {
  if (reason === 'io server disconnect' && token.get()) setTimeout(() => socket.connect(), 1000);
});
