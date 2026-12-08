import { describe, it, expect } from 'vitest';
import {
  MAX_LINES,
  MAX_SCORE,
  PSEUDO_MAX_LENGTH,
  levelForLines,
  validateScoreInput,
} from '../src/validation.js';

const valid = { pseudo: 'Ouss', score: 1200, level: 2, lines: 12 };

describe('levelForLines', () => {
  it('suit la règle du jeu : un niveau de plus toutes les 10 lignes', () => {
    expect(levelForLines(0)).toBe(1);
    expect(levelForLines(9)).toBe(1);
    expect(levelForLines(10)).toBe(2);
    expect(levelForLines(25)).toBe(3);
  });
});

describe('validateScoreInput', () => {
  it('accepte un score correct', () => {
    expect(validateScoreInput(valid)).toEqual({ ok: true, value: valid });
  });

  it('accepte une partie à zéro', () => {
    const result = validateScoreInput({ pseudo: 'A', score: 0, level: 1, lines: 0 });
    expect(result.ok).toBe(true);
  });

  it('enlève les espaces autour du pseudo', () => {
    const result = validateScoreInput({ ...valid, pseudo: '  Ouss  ' });
    expect(result).toEqual({ ok: true, value: { ...valid, pseudo: 'Ouss' } });
  });

  it('accepte les accents, chiffres, espaces, tirets et tirets bas', () => {
    for (const pseudo of ['Éloïse', 'joueur 42', 'a-b_c']) {
      expect(validateScoreInput({ ...valid, pseudo }).ok).toBe(true);
    }
  });

  it('ignore les champs en trop', () => {
    const result = validateScoreInput({ ...valid, admin: true });
    expect(result).toEqual({ ok: true, value: valid });
  });

  it.each([
    ['rien du tout', undefined],
    ['null', null],
    ['un texte', 'bonjour'],
    ['un nombre', 42],
    ['un tableau', [valid]],
  ])('refuse un corps qui est %s', (_name, body) => {
    expect(validateScoreInput(body).ok).toBe(false);
  });

  it.each([
    ['sans pseudo', { score: 10, level: 1, lines: 0 }],
    ['pseudo vide', { ...valid, pseudo: '' }],
    ['pseudo fait d\'espaces', { ...valid, pseudo: '   ' }],
    ['pseudo trop long', { ...valid, pseudo: 'a'.repeat(PSEUDO_MAX_LENGTH + 1) }],
    ['pseudo numérique', { ...valid, pseudo: 123 }],
    ['pseudo avec des balises', { ...valid, pseudo: '<b>Ouss</b>' }],
    ['pseudo avec un point', { ...valid, pseudo: 'Ouss.' }],
  ])('refuse un pseudo invalide : %s', (_name, body) => {
    expect(validateScoreInput(body).ok).toBe(false);
  });

  it.each([
    ['score négatif', { ...valid, score: -1 }],
    ['score décimal', { ...valid, score: 10.5 }],
    ['score en texte', { ...valid, score: '1200' }],
    ['score absent', { pseudo: 'Ouss', level: 2, lines: 12 }],
    ['score déraisonnable', { ...valid, score: MAX_SCORE + 1 }],
    ['score infini', { ...valid, score: Infinity }],
    ['score NaN', { ...valid, score: Number.NaN }],
    ['lignes négatives', { ...valid, lines: -1 }],
    ['trop de lignes', { ...valid, lines: MAX_LINES + 1 }],
    ['niveau zéro', { ...valid, level: 0 }],
    ['niveau en texte', { ...valid, level: '2' }],
  ])('refuse un nombre invalide : %s', (_name, body) => {
    expect(validateScoreInput(body).ok).toBe(false);
  });

  it('refuse un niveau qui ne correspond pas aux lignes', () => {
    const result = validateScoreInput({ ...valid, level: 5, lines: 12 });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain('niveau');
  });

  it('donne un message qui nomme le champ en erreur', () => {
    const result = validateScoreInput({ ...valid, score: -5 });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain('score');
  });
});
