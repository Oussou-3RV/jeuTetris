import { describe, it, expect } from 'vitest';
import { PIECE_TYPES } from '../../src/game/pieces';
import { createSeededGenerator, createSeededRandom } from '../../src/game/spawn';
import { Game } from '../../src/game/game';

const take = (count: number, next: () => unknown) => Array.from({ length: count }, next);

describe('createSeededRandom', () => {
  it('donne la même suite pour la même graine', () => {
    expect(take(20, createSeededRandom(42))).toEqual(take(20, createSeededRandom(42)));
  });

  it('donne une suite différente pour une autre graine', () => {
    expect(take(20, createSeededRandom(1))).not.toEqual(take(20, createSeededRandom(2)));
  });

  it('ne donne que des nombres entre 0 inclus et 1 exclu', () => {
    for (const value of take(500, createSeededRandom(123456)) as number[]) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('accepte une graine négative ou énorme', () => {
    expect(() => take(5, createSeededRandom(-7))).not.toThrow();
    expect(() => take(5, createSeededRandom(2 ** 40))).not.toThrow();
  });
});

describe('createSeededGenerator', () => {
  it('donne les mêmes pièces dans le même ordre pour la même graine', () => {
    expect(take(50, createSeededGenerator(7))).toEqual(take(50, createSeededGenerator(7)));
  });

  it('ne produit que de vraies pièces', () => {
    for (const type of take(100, createSeededGenerator(99))) {
      expect(PIECE_TYPES).toContain(type);
    }
  });

  it('utilise les 7 pièces sur une longue suite', () => {
    expect(new Set(take(200, createSeededGenerator(5)))).toEqual(new Set(PIECE_TYPES));
  });

  it('donne deux parties identiques à deux joueurs qui ont la même graine', () => {
    const first = new Game(createSeededGenerator(2026));
    const second = new Game(createSeededGenerator(2026));

    for (let i = 0; i < 10; i++) {
      expect(first.current.type).toBe(second.current.type);
      expect(first.next).toBe(second.next);
      first.hardDrop();
      second.hardDrop();
    }
  });
});
