import { describe, it, expect } from 'vitest';
import { paintPause, paintPlay, paintSoundOff, paintSoundOn, pauseBars, playTriangle } from '../../src/ui/icons';
import { fakeGraphics } from './fakes';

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

describe('les icônes dessinées', () => {
  it('« pause » dessine deux rectangles dans la couleur donnée', () => {
    const { graphics, calls } = fakeGraphics();
    paintPause(graphics, 20, 0xf2f2f2);

    expect(calls[0]).toEqual({ method: 'fillStyle', args: [0xf2f2f2, 1] });
    expect(calls.filter((call) => call.method === 'fillRect')).toHaveLength(2);
  });

  it('« lecture » dessine un triangle', () => {
    const { graphics, calls } = fakeGraphics();
    paintPlay(graphics, 20, 0xf2f2f2);

    expect(calls.filter((call) => call.method === 'fillTriangle')).toHaveLength(1);
  });

  it('« son activé » dessine le haut-parleur et deux ondes', () => {
    const { graphics, calls } = fakeGraphics();
    paintSoundOn(graphics, 20, 0xf2f2f2);

    expect(calls.filter((call) => call.method === 'fillPoints')).toHaveLength(1);
    expect(calls.filter((call) => call.method === 'arc')).toHaveLength(2);
  });

  it('« son coupé » dessine le haut-parleur et une croix, sans ondes', () => {
    const { graphics, calls } = fakeGraphics();
    paintSoundOff(graphics, 20, 0xf2f2f2);

    expect(calls.filter((call) => call.method === 'fillPoints')).toHaveLength(1);
    expect(calls.filter((call) => call.method === 'lineBetween')).toHaveLength(2);
    expect(calls.filter((call) => call.method === 'arc')).toHaveLength(0);
  });
});
