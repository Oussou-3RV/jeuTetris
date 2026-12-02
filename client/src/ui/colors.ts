import type { PieceType } from '../game/pieces';

// Palette monochrome : noir, blanc et nuances de gris.
export const PALETTE = {
  background: 0x0b0b0b,
  panel: 0x141414,
  gridLine: 0x262626,
  border: 0x8a8a8a,
  text: 0xf2f2f2,
  mutedText: 0x8a8a8a,
  button: 0x1c1c1c,
  ghost: 0x6a6a6a,
  overlay: 0x000000,
} as const;

// Une nuance de gris par pièce, pour pouvoir les distinguer sans couleur.
export const PIECE_COLORS: Record<PieceType, number> = {
  I: 0xffffff,
  O: 0xe0e0e0,
  T: 0xc2c2c2,
  S: 0xa3a3a3,
  Z: 0x858585,
  J: 0x686868,
  L: 0x4d4d4d,
};

// Phaser veut des nombres pour les formes et du texte ('#rrggbb') pour les textes.
export function toCss(color: number): string {
  return `#${color.toString(16).padStart(6, '0')}`;
}

// Éclaircit (amount > 0, vers le blanc) ou assombrit (amount < 0, vers le noir) une couleur.
// amount va de -1 à 1 : 0 ne change rien, 1 donne du blanc, -1 du noir.
export function shade(color: number, amount: number): number {
  const target = amount >= 0 ? 255 : 0;
  const strength = Math.min(1, Math.abs(amount));
  const channel = (shift: number): number => {
    const value = (color >> shift) & 0xff;
    return Math.round(value + (target - value) * strength);
  };
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}
