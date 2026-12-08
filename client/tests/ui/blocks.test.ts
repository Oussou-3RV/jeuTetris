import { describe, it, expect } from 'vitest';
import { drawBlock } from '../../src/ui/blocks';
import { shade } from '../../src/ui/colors';
import { fakeGraphics } from './fakes';

const colorsUsed = (calls: { method: string; args: unknown[] }[]) =>
  calls.filter((call) => call.method === 'fillStyle').map((call) => call.args[0]);

describe('drawBlock', () => {
  it('commence par la face du bloc, dans la couleur donnée', () => {
    const { graphics, calls } = fakeGraphics();
    drawBlock(graphics, 40, 40, 30, 0x808080);

    expect(calls[0]).toEqual({ method: 'fillStyle', args: [0x808080, 1] });
    expect(calls[1]).toEqual({ method: 'fillRect', args: [41, 41, 28, 28] });
  });

  it('ajoute des bords plus clairs puis des bords plus sombres', () => {
    const { graphics, calls } = fakeGraphics();
    drawBlock(graphics, 0, 0, 30, 0x808080);

    expect(colorsUsed(calls)).toEqual([0x808080, shade(0x808080, 0.4), shade(0x808080, -0.4)]);
  });

  it('dessine 2 bords clairs et 2 bords sombres', () => {
    const { graphics, calls } = fakeGraphics();
    drawBlock(graphics, 0, 0, 30, 0x808080);

    expect(calls.filter((call) => call.method === 'fillRect')).toHaveLength(5);
  });

  it('garde les bords à l\'intérieur du bloc, même pour un petit bloc', () => {
    const { graphics, calls } = fakeGraphics();
    drawBlock(graphics, 10, 20, 12, 0xffffff);

    for (const call of calls.filter((c) => c.method === 'fillRect')) {
      const [x, y, width, height] = call.args as [number, number, number, number];
      expect(x).toBeGreaterThanOrEqual(10);
      expect(y).toBeGreaterThanOrEqual(20);
      expect(x + width).toBeLessThanOrEqual(10 + 12);
      expect(y + height).toBeLessThanOrEqual(20 + 12);
    }
  });
});
