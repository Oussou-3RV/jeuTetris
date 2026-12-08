import type Phaser from 'phaser';

export type RecordedCall = { method: string; args: unknown[] };

// Un faux objet Graphics : il ne dessine rien, il note seulement ce qu'on lui demande.
export function fakeGraphics(): { graphics: Phaser.GameObjects.Graphics; calls: RecordedCall[] } {
  const calls: RecordedCall[] = [];
  const graphics = new Proxy(
    {},
    {
      get: (_target, method) => (...args: unknown[]) => {
        calls.push({ method: String(method), args });
      },
    },
  );
  // Le Proxy répond à toutes les méthodes : on le présente comme un Graphics.
  return { graphics: graphics as Phaser.GameObjects.Graphics, calls };
}
