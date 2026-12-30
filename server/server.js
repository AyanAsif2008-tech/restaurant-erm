import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { app } from './app.js';
import { env } from './config/env.js';
import { connectDb } from './config/db.js';
import { attachSockets } from './sockets/index.js';

// When the client has been built, `npm start` serves it too (for any non-Vercel host).
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../client/dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('/{*path}', (req, res) => res.sendFile(path.join(dist, 'index.html')));
}

const server = http.createServer(app);
attachSockets(server);
await connectDb();
server.listen(env.port, () => console.log(`API listening on http://localhost:${env.port}`));
