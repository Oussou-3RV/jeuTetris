import { beforeEach, describe, it, expect } from 'vitest';
import type { ClientMessage } from '../src/protocol.js';
import { RoomManager } from '../src/rooms.js';

const rows = Array(20).fill('.'.repeat(10));

let manager: RoomManager;
let codes: string[];

beforeEach(() => {
  codes = ['AAAA', 'BBBB', 'CCCC'];
  manager = new RoomManager({ newCode: () => codes.shift() ?? 'ZZZZ', newSeed: () => 777 });
});

const create = (player: string, pseudo = 'Hôte') => manager.handle(player, { type: 'create', pseudo });
const join = (player: string, code: string, pseudo = 'Invité') =>
  manager.handle(player, { type: 'join', code, pseudo });

// Une partie démarrée entre « p1 » (hôte) et « p2 » (invité).
const startGame = () => {
  create('p1', 'Ouss');
  join('p2', 'AAAA', 'Yacine');
};

describe('créer une partie', () => {
  it('donne un code au joueur', () => {
    expect(create('p1')).toEqual([{ to: 'p1', message: { type: 'created', code: 'AAAA' } }]);
    expect(manager.roomCount).toBe(1);
  });

  it('donne un autre code si le premier est déjà pris', () => {
    codes = ['AAAA', 'AAAA', 'BBBB'];
    create('p1');
    const second = create('p2');
    expect(second[0]?.message).toEqual({ type: 'created', code: 'BBBB' });
  });

  it('refuse à un joueur déjà dans une partie', () => {
    create('p1');
    const again = create('p1');
    expect(again[0]?.message.type).toBe('error');
    expect(manager.roomCount).toBe(1);
  });
});

describe('rejoindre une partie', () => {
  it('démarre la partie : même graine, chacun son numéro et le pseudo de l\'autre', () => {
    create('p1', 'Ouss');
    const outgoing = join('p2', 'AAAA', 'Yacine');

    expect(outgoing).toEqual([
      { to: 'p1', message: { type: 'start', seed: 777, you: 0, opponent: 'Yacine' } },
      { to: 'p2', message: { type: 'start', seed: 777, you: 1, opponent: 'Ouss' } },
    ]);
  });

  it('accepte un code écrit en minuscules', () => {
    create('p1');
    expect(join('p2', 'aaaa')[0]?.message.type).toBe('start');
  });

  it('refuse un code qui n\'existe pas', () => {
    const outgoing = join('p2', 'ZZZZ');
    expect(outgoing).toHaveLength(1);
    expect(outgoing[0]).toMatchObject({ to: 'p2', message: { type: 'error' } });
  });

  it('refuse un troisième joueur', () => {
    startGame();
    const third = join('p3', 'AAAA');
    expect(third[0]?.message).toMatchObject({ type: 'error' });
  });

  it('refuse à un joueur déjà dans une partie', () => {
    create('p1');
    expect(join('p1', 'AAAA')[0]?.message.type).toBe('error');
  });
});

describe('pendant la partie', () => {
  it('transmet la grille à l\'adversaire seulement', () => {
    startGame();
    const outgoing = manager.handle('p1', { type: 'state', rows, score: 100, lines: 1 });
    expect(outgoing).toEqual([
      { to: 'p2', message: { type: 'opponentState', rows, score: 100, lines: 1 } },
    ]);
  });

  it('transmet une attaque sous forme de lignes grises', () => {
    startGame();
    const outgoing = manager.handle('p2', { type: 'attack', lines: 2, hole: 6 });
    expect(outgoing).toEqual([{ to: 'p1', message: { type: 'garbage', lines: 2, hole: 6 } }]);
  });

  it('ignore les messages d\'un joueur qui n\'est pas en partie', () => {
    const messages: ClientMessage[] = [
      { type: 'state', rows, score: 0, lines: 0 },
      { type: 'attack', lines: 1, hole: 0 },
      { type: 'gameOver' },
    ];
    for (const message of messages) expect(manager.handle('inconnu', message)).toEqual([]);
  });

  it('ignore les messages de jeu tant que l\'adversaire n\'est pas arrivé', () => {
    create('p1');
    expect(manager.handle('p1', { type: 'attack', lines: 1, hole: 0 })).toEqual([]);
    expect(manager.handle('p1', { type: 'gameOver' })).toEqual([]);
  });
});

describe('fin de partie', () => {
  it('donne la victoire à l\'adversaire de celui qui a perdu', () => {
    startGame();
    const outgoing = manager.handle('p1', { type: 'gameOver' });
    expect(outgoing).toEqual([
      { to: 'p1', message: { type: 'result', won: false, reason: 'gameOver' } },
      { to: 'p2', message: { type: 'result', won: true, reason: 'gameOver' } },
    ]);
  });

  it('libère la partie, et les joueurs peuvent en créer une autre', () => {
    startGame();
    manager.handle('p1', { type: 'gameOver' });

    expect(manager.roomCount).toBe(0);
    expect(create('p1')[0]?.message.type).toBe('created');
  });

  it('ne compte la fin qu\'une fois', () => {
    startGame();
    manager.handle('p1', { type: 'gameOver' });
    expect(manager.handle('p2', { type: 'gameOver' })).toEqual([]);
  });
});

describe('déconnexion', () => {
  it('donne la victoire à l\'adversaire quand un joueur part en pleine partie', () => {
    startGame();
    expect(manager.disconnect('p2')).toEqual([
      { to: 'p1', message: { type: 'result', won: true, reason: 'disconnect' } },
    ]);
    expect(manager.roomCount).toBe(0);
  });

  it('supprime la partie quand l\'hôte part avant l\'arrivée de l\'adversaire', () => {
    create('p1');
    expect(manager.disconnect('p1')).toEqual([]);
    expect(manager.roomCount).toBe(0);
    expect(join('p2', 'AAAA')[0]?.message.type).toBe('error');
  });

  it('ne fait rien pour un joueur qui n\'est dans aucune partie', () => {
    expect(manager.disconnect('inconnu')).toEqual([]);
  });
});
