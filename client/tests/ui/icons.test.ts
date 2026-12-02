import { describe, it, expect } from 'vitest';
import { pauseBars, playTriangle } from '../../src/ui/icons';

describe('pauseBars', () => {
  const [left, right] = pauseBars(20);

  it('donne deux barres de même taille', () => {
    expect(left.width).toBe(right.width);
    expect(left.height).toBe(right.height);
  });

  it('remplit toute la hauteur de l\'icône', () => {
    expect(left.y).toBe(-10);
    expect(left.height).toBe(20);
  });

  it('est symétrique par rapport au centre', () => {
    expect(left.x + left.width).toBeCloseTo(-right.x);
  });

  it('laisse un espace entre les deux barres', () => {
    expect(right.x).toBeGreaterThan(left.x + left.width);
  });
});

describe('playTriangle', () => {
  const points = playTriangle(20);

  it('reste dans le carré de l\'icône', () => {
    for (const point of points) {
      expect(Math.abs(point.x)).toBeLessThanOrEqual(10);
      expect(Math.abs(point.y)).toBeLessThanOrEqual(10);
    }
  });

  it('pointe vers la droite, au milieu de la hauteur', () => {
    const [top, bottom, tip] = points;
    expect(top.x).toBe(bottom.x);
    expect(top.y).toBe(-bottom.y);
    expect(tip.y).toBe(0);
    expect(tip.x).toBeGreaterThan(top.x);
  });
});
