import { describe, it, expect } from 'vitest';
import { parseServerMessage } from '../../src/net/protocol';

const rows = Array(20).fill('.'.repeat(10));
const json = (value: unknown) => JSON.stringify(value);

describe('parseServerMessage', () => {
  it.each([
    { type: 'created', code: 'ABCD' },
    { type: 'start', seed: 42, you: 0, opponent: 'Yacine' },
    { type: 'start', seed: 0, you: 1, opponent: 'Ouss' },
    { type: 'opponentState', rows, score: 100, lines: 1 },
    { type: 'garbage', lines: 2, hole: 9 },
    { type: 'result', won: true, reason: 'disconnect' },
    { type: 'result', won: false, reason: 'gameOver' },
    { type: 'error', message: 'Partie introuvable.' },
  ])('lit %j', (message) => {
    expect(parseServerMessage(json(message))).toEqual(message);
  });

  it.each([
    ['pas du texte', 42],
    ['pas du JSON', 'abc'],
    ['du JSON qui n\'est pas un objet', '[1]'],
    ['un type inconnu', json({ type: 'hack' })],
    ['created sans code', json({ type: 'created' })],
    ['start avec un numéro de joueur invalide', json({ type: 'start', seed: 1, you: 2, opponent: 'A' })],
    ['start avec une graine négative', json({ type: 'start', seed: -1, you: 0, opponent: 'A' })],
    ['opponentState avec trop peu de rangées', json({ type: 'opponentState', rows: [], score: 0, lines: 0 })],
    ['opponentState avec un score en texte', json({ type: 'opponentState', rows, score: '1', lines: 0 })],
    ['garbage avec un trou hors grille', json({ type: 'garbage', lines: 1, hole: 10 })],
    ['garbage avec des lignes décimales', json({ type: 'garbage', lines: 1.5, hole: 1 })],
    ['result avec une raison inconnue', json({ type: 'result', won: true, reason: 'x' })],
    ['result sans « won » booléen', json({ type: 'result', won: 'oui', reason: 'gameOver' })],
    ['error sans message', json({ type: 'error' })],
  ])('refuse %s', (_name, raw) => {
    expect(parseServerMessage(raw)).toBeUndefined();
  });
});
