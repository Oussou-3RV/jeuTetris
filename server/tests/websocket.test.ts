import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { afterEach, beforeEach, describe, it, expect } from 'vitest';
import { WebSocket } from 'ws';
import { attachWebSocket } from '../src/websocket.js';
import { RoomManager } from '../src/rooms.js';

let server: Server;
let url: string;
const opened: WebSocket[] = [];

beforeEach(async () => {
  server = createServer();
  attachWebSocket(server, new RoomManager({ newCode: () => 'ABCD', newSeed: () => 42 }));
  await new Promise<void>((resolve) => server.listen(0, resolve));
  url = `ws://localhost:${(server.address() as AddressInfo).port}/ws`;
});

afterEach(async () => {
  opened.splice(0).forEach((socket) => socket.terminate());
  await new Promise<void>((resolve) => server.close(() => resolve()));
});

// Un faux joueur : il se connecte et range les messages reçus pour les attendre un par un.
async function connect() {
  const socket = new WebSocket(url);
  opened.push(socket);
  const received: unknown[] = [];
  const waiting: ((message: unknown) => void)[] = [];
  socket.on('message', (data) => {
    const message: unknown = JSON.parse(data.toString());
    const next = waiting.shift();
    if (next) next(message);
    else received.push(message);
  });
  await new Promise<void>((resolve, reject) => {
    socket.once('open', () => resolve());
    socket.once('error', reject);
  });
  return {
    socket,
    send: (message: unknown) => socket.send(JSON.stringify(message)),
    next: () =>
      new Promise<unknown>((resolve) => {
        const ready = received.shift();
        if (ready !== undefined) resolve(ready);
        else waiting.push(resolve);
      }),
  };
}

describe('parties à deux par WebSocket', () => {
  it('fait jouer deux joueurs : création, départ, échange de grilles, attaque, fin', async () => {
    const host = await connect();
    const guest = await connect();

    host.send({ type: 'create', pseudo: 'Ouss' });
    expect(await host.next()).toEqual({ type: 'created', code: 'ABCD' });

    guest.send({ type: 'join', code: 'abcd', pseudo: 'Yacine' });
    expect(await host.next()).toEqual({ type: 'start', seed: 42, you: 0, opponent: 'Yacine' });
    expect(await guest.next()).toEqual({ type: 'start', seed: 42, you: 1, opponent: 'Ouss' });

    const rows = Array(20).fill('.'.repeat(10));
    host.send({ type: 'state', rows, score: 300, lines: 3 });
    expect(await guest.next()).toEqual({ type: 'opponentState', rows, score: 300, lines: 3 });

    guest.send({ type: 'attack', lines: 2, hole: 5 });
    expect(await host.next()).toEqual({ type: 'garbage', lines: 2, hole: 5 });

    host.send({ type: 'gameOver' });
    expect(await host.next()).toEqual({ type: 'result', won: false, reason: 'gameOver' });
    expect(await guest.next()).toEqual({ type: 'result', won: true, reason: 'gameOver' });
  });

  it('donne la victoire à l\'adversaire quand un joueur ferme sa connexion', async () => {
    const host = await connect();
    const guest = await connect();
    host.send({ type: 'create', pseudo: 'Ouss' });
    await host.next();
    guest.send({ type: 'join', code: 'ABCD', pseudo: 'Yacine' });
    await host.next();
    await guest.next();

    guest.socket.close();

    expect(await host.next()).toEqual({ type: 'result', won: true, reason: 'disconnect' });
  });

  it('répond par une erreur à un message illisible, sans fermer la connexion', async () => {
    const player = await connect();
    player.socket.send('pas du json');
    expect(await player.next()).toEqual({ type: 'error', message: 'Message illisible.' });

    player.send({ type: 'create', pseudo: 'Ouss' });
    expect(await player.next()).toEqual({ type: 'created', code: 'ABCD' });
  });

  it('répond par une erreur à un code de partie inconnu', async () => {
    const player = await connect();
    player.send({ type: 'join', code: 'QQQQ', pseudo: 'Ouss' });
    expect(await player.next()).toMatchObject({ type: 'error' });
  });

  it('refuse un message trop gros', async () => {
    const player = await connect();
    const closed = new Promise<number>((resolve) => player.socket.once('close', (code) => resolve(code)));
    player.socket.send('x'.repeat(10_000));
    expect(await closed).toBe(1009);
  });
});
