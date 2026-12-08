import { describe, it, expect } from 'vitest';
import { PALETTE } from '../../src/ui/colors';
import { FONT_FAMILY, FONT_NAME, textStyle } from '../../src/ui/theme';

describe('textStyle', () => {
  it('donne la taille en pixels et la police du jeu', () => {
    const style = textStyle(20);
    expect(style.fontSize).toBe('20px');
    expect(style.fontFamily).toBe(FONT_FAMILY);
    expect(FONT_FAMILY).toContain(FONT_NAME);
  });

  it('a une police de secours si la police du jeu ne charge pas', () => {
    expect(FONT_FAMILY).toContain('sans-serif');
  });

  it('écrit le texte en blanc, en poids moyen, par défaut', () => {
    const style = textStyle(16);
    expect(style.color).toBe('#f2f2f2');
    expect(style.fontStyle).toBe('500');
  });

  it('accepte une autre couleur et un autre poids', () => {
    const style = textStyle(16, PALETTE.mutedText, 700);
    expect(style.color).toBe('#8a8a8a');
    expect(style.fontStyle).toBe('700');
  });
});
