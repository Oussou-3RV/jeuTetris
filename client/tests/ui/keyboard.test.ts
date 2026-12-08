import type Phaser from 'phaser';
import { describe, it, expect, vi } from 'vitest';
import { listenToKeys } from '../../src/ui/keyboard';

type Handler = (...args: unknown[]) => void;

// Une fausse scène : un clavier qui retient ses écouteurs et des événements de scène.
function fakeScene(withKeyboard = true) {
  const keyboardListeners: Record<string, Handler[]> = {};
  const sceneListeners: Record<string, Handler[]> = {};
  const keyboard = {
    on: vi.fn((name: string, handler: Handler) => {
      (keyboardListeners[name] ??= []).push(handler);
    }),
    off: vi.fn((name: string, handler: Handler) => {
      keyboardListeners[name] = (keyboardListeners[name] ?? []).filter((h) => h !== handler);
    }),
  };
  const scene = {
    input: { keyboard: withKeyboard ? keyboard : null },
    events: {
      once: (name: string, handler: Handler) => {
        (sceneListeners[name] ??= []).push(handler);
      },
    },
  };
  return {
    scene: scene as unknown as Phaser.Scene,
    keyboard,
    keyboardListeners,
    emitSceneEvent: (name: string) => (sceneListeners[name] ?? []).forEach((handler) => handler()),
  };
}

describe('listenToKeys', () => {
  it('transmet les touches enfoncées à la fonction donnée', () => {
    const { scene, keyboardListeners } = fakeScene();
    const handler = vi.fn();
    listenToKeys(scene, handler);

    const event = new Event('keydown');
    keyboardListeners.keydown?.forEach((listener) => listener(event));

    expect(handler).toHaveBeenCalledWith(event);
  });

  it('arrête d\'écouter quand la scène se termine', () => {
    const { scene, keyboard, keyboardListeners, emitSceneEvent } = fakeScene();
    const handler = vi.fn();
    listenToKeys(scene, handler);

    emitSceneEvent('shutdown');

    expect(keyboard.off).toHaveBeenCalledWith('keydown', handler);
    expect(keyboardListeners.keydown).toEqual([]);
  });

  it('ne plante pas quand il n\'y a pas de clavier', () => {
    const { scene } = fakeScene(false);
    expect(() => listenToKeys(scene, vi.fn())).not.toThrow();
  });
});
