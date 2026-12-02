import type Phaser from 'phaser';

// Écoute le clavier pendant la vie de la scène et arrête d'écouter quand elle se termine.
export function listenToKeys(scene: Phaser.Scene, handler: (event: KeyboardEvent) => void): void {
  const keyboard = scene.input.keyboard;
  if (keyboard === null) return;

  keyboard.on('keydown', handler);
  scene.events.once('shutdown', () => {
    keyboard.off('keydown', handler);
  });
}
