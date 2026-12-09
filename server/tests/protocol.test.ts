import { describe, it, expect } from 'vitest';
import { normalizeRoomCode, parseClientMessage } from '../src/protocol.js';

const emptyRows = Array(20).fill('.'.repeat(10));
const json = (value: unknown) => JSON.stringify(value);

describe('normalizeRoomCode', () => {
  it('accepte 4 lettres et les met en majuscules', () => {
    expect(normalizeRoomCode('abcd')).toBe('ABCD');
    expect(normalizeRoomCode('  QRST ')).toBe('QRST');
  });

  it.each(['', 'ABC', 'ABCDE', 'AB1D', 'AB D', '<b>', 42, undefined, null])('refuse %j', (code) => {
    expect(normalizeRoomCode(code)).toBeUndefined();
  });
});

describe('parseClientMessage', () => {
  it('lit « create » avec un pseudo valide', () => {
    expect(parseClientMessage(json({ type: 'create', pseudo: ' Ouss ' }))).toEqual({
      type: 'create',
      pseudo: 'Ouss',
    });
  });

  it('lit « join » avec un code et un pseudo valides', () => {
    expect(parseClientMessage(json({ type: 'join', code: 'abcd', pseudo: 'Yacine' }))).toEqual({
      type: 'join',
      code: 'ABCD',
      pseudo: 'Yacine',
    });
  });

  it('lit « state » avec une grille correcte', () => {
    const message = { type: 'state', rows: emptyRows, score: 300, lines: 3 };
    expect(parseClientMessage(json(message))).toEqual(message);
  });

  it('lit « attack » et « gameOver »', () => {
    expect(parseClientMessage(json({ type: 'attack', lines: 2, hole: 4 }))).toEqual({
      type: 'attack',
      lines: 2,
      hole: 4,
    });
    expect(parseClientMessage(json({ type: 'gameOver' }))).toEqual({ type: 'gameOver' });
  });

  it.each([
    ['pas du JSON', 'ceci n\'est pas du json'],
    ['un nombre', '42'],
    ['null', 'null'],
    ['un tableau', '[1,2]'],
    ['un type inconnu', json({ type: 'hack' })],
    ['pas de type', json({ pseudo: 'A' })],
    ['create sans pseudo', json({ type: 'create' })],
    ['create avec un pseudo interdit', json({ type: 'create', pseudo: '<b>' })],
    ['join avec un mauvais code', json({ type: 'join', code: '12', pseudo: 'A' })],
    ['join sans pseudo', json({ type: 'join', code: 'ABCD' })],
  ])('refuse : %s', (_name, raw) => {
    expect(parseClientMessage(raw)).toBeUndefined();
  });

  it.each([
    ['trop peu de rangées', { rows: emptyRows.slice(1), score: 0, lines: 0 }],
    ['une rangée trop courte', { rows: [...emptyRows.slice(1), '...'], score: 0, lines: 0 }],
    ['un caractère interdit', { rows: [...emptyRows.slice(1), '.....X....'], score: 0, lines: 0 }],
    ['un score négatif', { rows: emptyRows, score: -1, lines: 0 }],
    ['un score décimal', { rows: emptyRows, score: 1.5, lines: 0 }],
    ['un score énorme', { rows: emptyRows, score: 10 ** 12, lines: 0 }],
    ['des lignes en texte', { rows: emptyRows, score: 0, lines: '3' }],
  ])('refuse « state » avec %s', (_name, body) => {
    expect(parseClientMessage(json({ type: 'state', ...body }))).toBeUndefined();
  });

  it.each([
    ['0 ligne', { lines: 0, hole: 3 }],
    ['5 lignes', { lines: 5, hole: 3 }],
    ['un trou hors grille', { lines: 2, hole: 10 }],
    ['un trou négatif', { lines: 2, hole: -1 }],
    ['un trou décimal', { lines: 2, hole: 1.5 }],
  ])('refuse « attack » avec %s', (_name, body) => {
    expect(parseClientMessage(json({ type: 'attack', ...body }))).toBeUndefined();
  });
});
