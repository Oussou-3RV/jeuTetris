import type Phaser from 'phaser';

export type Rect = { x: number; y: number; width: number; height: number };
export type Point = { x: number; y: number };

// Un peintre dessine une icône centrée sur (0, 0), dans un carré de côté `size`.
export type IconPainter = (graphics: Phaser.GameObjects.Graphics, size: number, color: number) => void;

// Les deux barres de l'icône « pause ».
export function pauseBars(size: number): [Rect, Rect] {
  const width = size * 0.28;
  const gap = size * 0.24;
  return [
    { x: -(gap / 2 + width), y: -size / 2, width, height: size },
    { x: gap / 2, y: -size / 2, width, height: size },
  ];
}

// Le triangle de l'icône « lecture », décalé un peu vers la gauche pour paraître centré.
export function playTriangle(size: number): [Point, Point, Point] {
  return [
    { x: -size * 0.3, y: -size / 2 },
    { x: -size * 0.3, y: size / 2 },
    { x: size * 0.5, y: 0 },
  ];
}

export const paintPause: IconPainter = (graphics, size, color) => {
  graphics.fillStyle(color, 1);
  pauseBars(size).forEach((bar) => graphics.fillRect(bar.x, bar.y, bar.width, bar.height));
};

export const paintPlay: IconPainter = (graphics, size, color) => {
  const [a, b, c] = playTriangle(size);
  graphics.fillStyle(color, 1);
  graphics.fillTriangle(a.x, a.y, b.x, b.y, c.x, c.y);
};

function paintSpeaker(graphics: Phaser.GameObjects.Graphics, size: number, color: number): void {
  const s = size;
  graphics.fillStyle(color, 1);
  graphics.fillPoints(
    [
      { x: -0.5 * s, y: -0.2 * s },
      { x: -0.28 * s, y: -0.2 * s },
      { x: 0.02 * s, y: -0.45 * s },
      { x: 0.02 * s, y: 0.45 * s },
      { x: -0.28 * s, y: 0.2 * s },
      { x: -0.5 * s, y: 0.2 * s },
    ],
    true,
  );
}

export const paintSoundOn: IconPainter = (graphics, size, color) => {
  paintSpeaker(graphics, size, color);
  graphics.lineStyle(2, color, 1);
  [0.26, 0.5].forEach((radius) => {
    graphics.beginPath();
    graphics.arc(0.02 * size, 0, radius * size, -0.75, 0.75, false);
    graphics.strokePath();
  });
};

export const paintSoundOff: IconPainter = (graphics, size, color) => {
  paintSpeaker(graphics, size, color);
  graphics.lineStyle(2, color, 1);
  graphics.lineBetween(0.2 * size, -0.2 * size, 0.55 * size, 0.2 * size);
  graphics.lineBetween(0.55 * size, -0.2 * size, 0.2 * size, 0.2 * size);
};
