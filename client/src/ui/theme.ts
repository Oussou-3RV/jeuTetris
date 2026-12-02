import type Phaser from 'phaser';
import { PALETTE, toCss } from './colors';

// Police variable (installée avec @fontsource-variable) : un seul fichier pour tous les poids.
export const FONT_NAME = 'Bricolage Grotesque Variable';
export const FONT_FAMILY = `"${FONT_NAME}", system-ui, sans-serif`;

export type FontWeight = 400 | 500 | 600 | 700;

export function textStyle(
  size: number,
  color: number = PALETTE.text,
  weight: FontWeight = 500,
): Phaser.Types.GameObjects.Text.TextStyle {
  return {
    fontFamily: FONT_FAMILY,
    fontSize: `${size}px`,
    fontStyle: String(weight),
    color: toCss(color),
  };
}
