import { describe, it, expect } from 'vitest';
import { PIECE_TYPES } from '../../src/game/pieces';
import { GARBAGE_COLOR, PIECE_COLORS, cellColor, shade, toCss } from '../../src/ui/colors';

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

describe('shade', () => {
  it('ne change rien avec 0', () => {
    expect(shade(0x808080, 0)).toBe(0x808080);
    expect(shade(0x123456, 0)).toBe(0x123456);
  });

  it('donne du blanc avec 1 et du noir avec -1', () => {
    expect(shade(0x808080, 1)).toBe(0xffffff);
    expect(shade(0x808080, -1)).toBe(0x000000);
  });

  it('éclaircit ou assombrit à mi-chemin', () => {
    expect(shade(0x000000, 0.5)).toBe(0x808080);
    expect(shade(0xffffff, -0.5)).toBe(0x808080);
  });

  it('traite chaque canal séparément', () => {
    expect(shade(0xff0000, -0.5)).toBe(0x800000);
  });

  it('reste dans les limites au-delà de ±1', () => {
    expect(shade(0x808080, 5)).toBe(0xffffff);
    expect(shade(0x808080, -5)).toBe(0x000000);
  });
});

describe('cellColor', () => {
  it('donne la couleur de la pièce pour une case de pièce', () => {
    expect(cellColor('T')).toBe(PIECE_COLORS.T);
  });

  it('donne une couleur propre aux lignes grises', () => {
    expect(cellColor('G')).toBe(GARBAGE_COLOR);
  });

  it('rend les lignes grises plus sombres que toutes les pièces', () => {
    for (const type of PIECE_TYPES) {
      expect(GARBAGE_COLOR).toBeLessThan(PIECE_COLORS[type]);
    }
  });
});
