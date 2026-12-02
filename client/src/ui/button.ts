import type Phaser from 'phaser';
import { PALETTE, toCss } from './colors';
import { textStyle } from './theme';

const BUTTON_WIDTH = 280;

// Un bouton est un texte cliquable : clair sur fond sombre, inversé quand la souris passe dessus.
export function createButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  onClick: () => void,
): Phaser.GameObjects.Text {
  const normal = { color: toCss(PALETTE.text), backgroundColor: toCss(PALETTE.button) };
  const hover = { color: toCss(PALETTE.background), backgroundColor: toCss(PALETTE.text) };

  const button = scene.add
    .text(x, y, label, {
      ...textStyle(22),
      ...normal,
      fixedWidth: BUTTON_WIDTH,
      align: 'center',
      padding: { x: 0, y: 10 },
    })
    .setOrigin(0.5)
    .setInteractive({ useHandCursor: true });

  button.on('pointerover', () => button.setStyle(hover));
  button.on('pointerout', () => button.setStyle(normal));
  button.on('pointerup', onClick);
  return button;
}
