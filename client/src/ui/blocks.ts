import type Phaser from 'phaser';
import { shade } from './colors';

// Un bloc de Tetris en relief : face unie, bords du haut et de gauche plus clairs,
// bords du bas et de droite plus sombres. Sert pour la grille, l'aperçu et le titre.
export function drawBlock(
  graphics: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  size: number,
  color: number,
): void {
  const inner = size - 2;
  const left = x + 1;
  const top = y + 1;
  const edge = Math.max(1, Math.floor(size / 8));

  graphics.fillStyle(color, 1);
  graphics.fillRect(left, top, inner, inner);

  graphics.fillStyle(shade(color, 0.4), 1);
  graphics.fillRect(left, top, inner, edge);
  graphics.fillRect(left, top + edge, edge, inner - edge);

  graphics.fillStyle(shade(color, -0.4), 1);
  graphics.fillRect(left + edge, top + inner - edge, inner - edge, edge);
  graphics.fillRect(left + inner - edge, top + edge, edge, inner - 2 * edge);
}
