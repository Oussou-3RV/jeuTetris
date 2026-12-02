import { describe, it, expect } from 'vitest';
import { PIECE_TYPES } from '../../src/game/pieces';
import { PIECE_COLORS, toCss } from '../../src/ui/colors';

describe('toCss', () => {
  it('convertit un nombre en couleur CSS', () => {
    expect(toCss(0xf2f2f2)).toBe('#f2f2f2');
    expect(toCss(0xffffff)).toBe('#ffffff');
  });

  it('garde les zéros du début', () => {
    expect(toCss(0x0b0b0b)).toBe('#0b0b0b');
    expect(toCss(0x000000)).toBe('#000000');
  });
});

describe('PIECE_COLORS', () => {
  it('donne une couleur à chacune des 7 pièces', () => {
    for (const type of PIECE_TYPES) {
      expect(PIECE_COLORS[type]).toBeTypeOf('number');
    }
  });

  it('utilise une nuance différente pour chaque pièce', () => {
    const couleurs = PIECE_TYPES.map((type) => PIECE_COLORS[type]);
    expect(new Set(couleurs).size).toBe(PIECE_TYPES.length);
  });

  it('reste en niveaux de gris (rouge = vert = bleu)', () => {
    for (const type of PIECE_TYPES) {
      const couleur = PIECE_COLORS[type];
      const rouge = (couleur >> 16) & 0xff;
      const vert = (couleur >> 8) & 0xff;
      const bleu = couleur & 0xff;
      expect(vert).toBe(rouge);
      expect(bleu).toBe(rouge);
    }
  });
});
