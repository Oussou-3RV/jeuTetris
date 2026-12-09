import { beforeEach, describe, it, expect } from 'vitest';
import { OnlineClient, type ClientEvent } from '../../src/net/connection';
import { socketUrl } from '../../src/net/config';
import { FakeSocket } from './fakeSocket';

let sockets: FakeSocket[];
let client: OnlineClient;
let events: ClientEvent[];

beforeEach(() => {
  sockets = [];
  client = new OnlineClient((url) => {
    const socket = new FakeSocket(url);
    sockets.push(socket);
    return socket;
  }, 'ws://serveur/ws');
  events = [];
  client.subscribe((event) => events.push(event));
});

describe('OnlineClient', () => {
  it('ouvre la connexion au premier envoi, à l\'adresse donnée', () => {
    client.send({ type: 'create', pseudo: 'Ouss' });
    expect(sockets).toHaveLength(1);
    expect(sockets[0]?.url).toBe('ws://serveur/ws');
  });

  it('garde les messages envoyés avant l\'ouverture, puis les envoie dans l\'ordre', () => {
    client.send({ type: 'create', pseudo: 'Ouss' });
    client.send({ type: 'gameOver' });
    expect(sockets[0]?.sent).toEqual([]);

    sockets[0]?.open();

    expect(sockets[0]?.sent.map((text) => JSON.parse(text))).toEqual([
      { type: 'create', pseudo: 'Ouss' },
      { type: 'gameOver' },
    ]);
    expect(client.isOpen).toBe(true);
  });

  it('envoie tout de suite quand la connexion est ouverte', () => {
    client.send({ type: 'gameOver' });
    sockets[0]?.open();
    client.send({ type: 'attack', lines: 2, hole: 3 });
    expect(sockets[0]?.sent).toHaveLength(2);
  });

  it('réutilise la même connexion pour tous les messages', () => {
    client.send({ type: 'gameOver' });
    client.send({ type: 'gameOver' });
    expect(sockets).toHaveLength(1);
  });

  it('transmet les messages du serveur aux abonnés', () => {
    client.send({ type: 'create', pseudo: 'Ouss' });
    sockets[0]?.receive({ type: 'created', code: 'ABCD' });
    expect(events).toEqual([{ type: 'created', code: 'ABCD' }]);
  });

  it('ignore les messages illisibles', () => {
    client.send({ type: 'create', pseudo: 'Ouss' });
    sockets[0]?.receive('pas du json');
    sockets[0]?.receive({ type: 'inconnu' });
    expect(events).toEqual([]);
  });

  it('prévient tous les abonnés, et plus ceux qui se sont désabonnés', () => {
    const other: ClientEvent[] = [];
    const unsubscribe = client.subscribe((event) => other.push(event));
    client.send({ type: 'create', pseudo: 'Ouss' });

    sockets[0]?.receive({ type: 'created', code: 'AAAA' });
    unsubscribe();
    sockets[0]?.receive({ type: 'created', code: 'BBBB' });

    expect(events).toHaveLength(2);
    expect(other).toHaveLength(1);
  });

  it('signale la perte de connexion une seule fois (erreur + fermeture)', () => {
    client.send({ type: 'create', pseudo: 'Ouss' });
    sockets[0]?.drop();
    expect(events).toEqual([{ type: 'connectionLost' }]);
    expect(client.isOpen).toBe(false);
  });

  it('ne signale rien quand c\'est nous qui fermons', () => {
    client.send({ type: 'create', pseudo: 'Ouss' });
    const socket = sockets[0];
    client.close();
    socket?.drop();

    expect(socket?.closed).toBe(true);
    expect(events).toEqual([]);
  });

  it('close() annule les messages en attente', () => {
    client.send({ type: 'create', pseudo: 'Ouss' });
    const socket = sockets[0];
    client.close();
    socket?.open();
    expect(socket?.sent).toEqual([]);
  });
});

describe('socketUrl', () => {
  it('utilise ws:// pour une page en http', () => {
    expect(socketUrl({ protocol: 'http:', host: 'localhost:5173' }, undefined)).toBe('ws://localhost:5173/ws');
  });

  it('utilise wss:// pour une page en https', () => {
    expect(socketUrl({ protocol: 'https:', host: 'tetris.example' }, undefined)).toBe('wss://tetris.example/ws');
  });

  it('préfère l\'adresse configurée', () => {
    expect(socketUrl({ protocol: 'http:', host: 'x' }, 'wss://autre/ws')).toBe('wss://autre/ws');
  });

  it('ignore une adresse configurée vide', () => {
    expect(socketUrl({ protocol: 'http:', host: 'x' }, '')).toBe('ws://x/ws');
  });
});
