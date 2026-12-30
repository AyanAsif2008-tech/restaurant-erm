// Vercel entry point: the same Express app and Socket.IO server as `npm start`.
import http from 'node:http';
import { app } from '../server/app.js';
import { attachSockets } from '../server/sockets/index.js';

const server = http.createServer(app);
attachSockets(server);

export default server;
