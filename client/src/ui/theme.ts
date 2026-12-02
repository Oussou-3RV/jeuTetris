import type Phaser from 'phaser';
import { PALETTE, toCss } from './colors';

export const FONT_FAMILY = 'Menlo, Consolas, "Courier New", monospace';

export function textStyle(
  size: number,
  color: number = PALETTE.text,
): Phaser.Types.GameObjects.Text.TextStyle {
  return { fontFamily: FONT_FAMILY, fontSize: `${size}px`, color: toCss(color) };
}
