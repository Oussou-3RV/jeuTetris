import { randomUUID } from 'node:crypto';
import type { Server } from 'node:http';
import { WebSocket, WebSocketServer } from 'ws';
import { parseClientMessage, type ServerMessage } from './protocol.js';
import { RoomManager, type Outgoing, type PlayerId } from './rooms.js';

export const WEBSOCKET_PATH = '/ws';
const MAX_MESSAGE_BYTES = 4096;

// Branche les parties à deux sur le serveur HTTP : chaque connexion devient un joueur,
// chaque message reçu est vérifié puis confié au RoomManager, qui dit à qui répondre.
export function attachWebSocket(server: Server, manager: RoomManager = new RoomManager()): WebSocketServer {
  const wss = new WebSocketServer({ server, path: WEBSOCKET_PATH, maxPayload: MAX_MESSAGE_BYTES });
  const sockets = new Map<PlayerId, WebSocket>();

  const send = (to: PlayerId, message: ServerMessage): void => {
    const socket = sockets.get(to);
    if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
  };
  const dispatch = (outgoing: Outgoing[]): void => outgoing.forEach(({ to, message }) => send(to, message));

  wss.on('connection', (socket) => {
    const id = randomUUID();
    sockets.set(id, socket);

    socket.on('message', (data) => {
      const message = parseClientMessage(data.toString());
      if (message === undefined) {
        send(id, { type: 'error', message: 'Message illisible.' });
        return;
      }
      dispatch(manager.handle(id, message));
    });

    socket.on('close', () => {
      sockets.delete(id);
      dispatch(manager.disconnect(id));
    });
    socket.on('error', () => socket.close());
  });

  return wss;
}
