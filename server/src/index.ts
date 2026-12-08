import { createServer } from 'node:http';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DEFAULT_CLIENT_ORIGIN, createApp } from './app.js';
import { openDatabase } from './database.js';
import { attachWebSocket } from './websocket.js';

const port = Number(process.env.PORT ?? 3001);
const databasePath = process.env.DB_PATH ?? 'data/tetris.db';
const clientOrigins = (process.env.CLIENT_ORIGIN ?? DEFAULT_CLIENT_ORIGIN).split(',');

mkdirSync(dirname(databasePath), { recursive: true });
const app = createApp(openDatabase(databasePath), { clientOrigins });

// Le même serveur répond aux requêtes HTTP (scores) et aux connexions WebSocket (parties à deux).
const server = createServer(app);
attachWebSocket(server);

server.listen(port, () => {
  console.log(`Serveur Tetris sur http://localhost:${port} (base : ${databasePath})`);
});
