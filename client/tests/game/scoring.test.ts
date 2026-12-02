import { describe, it, expect } from 'vitest';
import { dropIntervalMs, levelForLines, pointsForLines } from '../../src/game/scoring';

describe('pointsForLines', () => {
  it.each([
    [0, 0],
    [1, 100],
    [2, 300],
    [3, 500],
    [4, 800],
  ])('%i ligne(s) au niveau 1 rapportent %i points', (lignes, points) => {
    expect(pointsForLines(lignes, 1)).toBe(points);
  });

  it('multiplie les points par le niveau', () => {
    expect(pointsForLines(1, 3)).toBe(300);
    expect(pointsForLines(2, 2)).toBe(600);
    expect(pointsForLines(4, 5)).toBe(4000);
  });

  it('refuse un nombre de lignes impossible', () => {
    expect(() => pointsForLines(5, 1)).toThrow(RangeError);
    expect(() => pointsForLines(-1, 1)).toThrow(RangeError);
  });
});

describe('levelForLines', () => {
  it.each([
    [0, 1],
    [9, 1],
    [10, 2],
    [19, 2],
    [20, 3],
    [95, 10],
  ])('%i lignes éliminées donnent le niveau %i', (lignes, niveau) => {
    expect(levelForLines(lignes)).toBe(niveau);
  });
});

describe('dropIntervalMs', () => {
  it('part de 1000 ms au niveau 1', () => {
    expect(dropIntervalMs(1)).toBe(1000);
  });

  it('diminue quand le niveau augmente', () => {
    expect(dropIntervalMs(2)).toBe(920);
    for (let niveau = 1; niveau < 12; niveau++) {
      expect(dropIntervalMs(niveau + 1)).toBeLessThan(dropIntervalMs(niveau));
    }
  });

  it('ne descend jamais sous 100 ms', () => {
    expect(dropIntervalMs(50)).toBe(100);
    expect(dropIntervalMs(1000)).toBe(100);
  });
});
