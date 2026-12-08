import { beforeEach, describe, it, expect } from 'vitest';
import { Game } from '../../src/game/game';
import { createSeededGenerator } from '../../src/game/spawn';
import { decodeSnapshot } from '../../src/game/snapshot';
import type { ClientMessage } from '../../src/net/protocol';
import { VersusMatch } from '../../src/net/versus';
import { sequence } from '../game/helpers';

let sent: ClientMessage[];
const send = (message: ClientMessage) => sent.push(message);

beforeEach(() => {
  sent = [];
});

const newMatch = (game = new Game(createSeededGenerator(1)), random = () => 0.35) =>
  ({ game, match: new VersusMatch(game, send, 'Yacine', random) });

// Remplit presque toute la grille : il ne manque que les colonnes 0 à 3 des 4 dernières rangées,
// où une pièce I verticale pose des lignes.
const nearlyFullGame = (...pieces: Parameters<typeof sequence>) => {
  const game = new Game(sequence(...pieces));
  return game;
};

describe('VersusMatch.perform', () => {
  it('envoie l\'état de la grille après chaque action', () => {
    const { game, match } = newMatch();
    match.perform(() => game.moveLeft());

    expect(sent).toHaveLength(1);
    const message = sent[0];
    expect(message?.type).toBe('state');
    if (message?.type === 'state') {
      expect(decodeSnapshot(message.rows)).toBeDefined();
      expect(message.score).toBe(0);
    }
  });

  it('ne fait rien une fois la partie terminée', () => {
    const { game, match } = newMatch();
    match.receive({ type: 'result', won: true, reason: 'gameOver' });
    match.perform(() => game.moveLeft());
    expect(sent).toEqual([]);
  });

  it('annonce la défaite une seule fois quand la grille est pleine', () => {
    const { game, match } = newMatch();
    for (let i = 0; i < 40 && game.status !== 'gameOver'; i++) match.perform(() => game.hardDrop());

    expect(game.status).toBe('gameOver');
    expect(sent.filter((message) => message.type === 'gameOver')).toHaveLength(1);

    match.perform(() => game.hardDrop());
    expect(sent.filter((message) => message.type === 'gameOver')).toHaveLength(1);
  });

  it('n\'attaque pas quand aucune ligne n\'est éliminée', () => {
    const { game, match } = newMatch();
    match.perform(() => game.hardDrop());
    expect(sent.some((message) => message.type === 'attack')).toBe(false);
  });
});

describe('VersusMatch.receive', () => {
  it('garde la grille et le score de l\'adversaire', () => {
    const { match } = newMatch();
    const grid = Array(20).fill('.'.repeat(10));
    grid[19] = 'IIII......';

    match.receive({ type: 'opponentState', rows: grid, score: 500, lines: 4 });

    expect(match.opponent.score).toBe(500);
    expect(match.opponent.lines).toBe(4);
    expect(match.opponent.grid?.[19]?.slice(0, 4)).toEqual(['I', 'I', 'I', 'I']);
  });

  it('ignore une grille mal formée', () => {
    const { match } = newMatch();
    match.receive({ type: 'opponentState', rows: ['x'], score: 9, lines: 9 });
    expect(match.opponent.grid).toBeUndefined();
    expect(match.opponent.score).toBe(0);
  });

  it('ajoute les lignes grises reçues à la grille, avec le trou demandé', () => {
    const { game, match } = newMatch();

    const hit = match.receive({ type: 'garbage', lines: 2, hole: 7 });

    expect(hit).toBe(true);
    expect(game.grid[19]?.[7]).toBeNull();
    expect(game.grid[19]?.[0]).toBe('G');
    expect(game.grid[18]?.[0]).toBe('G');
    expect(sent.some((message) => message.type === 'state')).toBe(true);
  });

  it('annonce la défaite si les lignes grises remplissent la grille', () => {
    const { game, match } = newMatch();
    for (let i = 0; i < 20; i++) match.receive({ type: 'garbage', lines: 4, hole: 0 });

    expect(game.status).toBe('gameOver');
    expect(sent.filter((message) => message.type === 'gameOver')).toHaveLength(1);
  });

  it('enregistre le résultat envoyé par le serveur', () => {
    const { match } = newMatch();
    expect(match.result).toBeUndefined();
    expect(match.isOver).toBe(false);

    match.receive({ type: 'result', won: true, reason: 'disconnect' });

    expect(match.result).toEqual({ won: true, reason: 'disconnect' });
    expect(match.isOver).toBe(true);
  });

  it('ignore les autres messages', () => {
    const { match } = newMatch();
    expect(match.receive({ type: 'created', code: 'ABCD' })).toBe(false);
    expect(sent).toEqual([]);
  });
});

describe('attaque quand des lignes sont éliminées', () => {
  // Une pièce I couchée sur la rangée du bas, avec 6 cases déjà remplies, ferait 0 ligne : on
  // prépare plutôt une grille où deux pièces O complètent deux rangées.
  it('envoie une ligne grise pour deux lignes éliminées, avec le trou tiré au hasard', () => {
    const game = nearlyFullGame('O', 'O', 'O', 'O', 'O', 'O');
    const match = new VersusMatch(game, send, 'Yacine', () => 0.35);

    // Cinq pièces O côte à côte remplissent les deux rangées du bas (10 colonnes).
    const columns = [0, 2, 4, 6, 8];
    for (const target of columns) {
      while (game.current.col > target) match.perform(() => game.moveLeft());
      while (game.current.col < target) match.perform(() => game.moveRight());
      match.perform(() => game.hardDrop());
    }

    const attack = sent.find((message) => message.type === 'attack');
    expect(attack).toEqual({ type: 'attack', lines: 1, hole: 3 });
    expect(game.lines).toBe(2);
  });
});
