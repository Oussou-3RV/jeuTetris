import { describe, it, expect } from 'vitest';
import { SoundEffects } from '../../src/ui/sound';

describe('SoundEffects', () => {
  it('démarre avec le son activé', () => {
    expect(new SoundEffects().isMuted).toBe(false);
  });

  it('toggleMute alterne entre coupé et activé', () => {
    const sons = new SoundEffects();
    expect(sons.toggleMute()).toBe(true);
    expect(sons.isMuted).toBe(true);
    expect(sons.toggleMute()).toBe(false);
    expect(sons.isMuted).toBe(false);
  });

  it('ne plante pas quand le navigateur n\'a pas d\'audio', () => {
    const sons = new SoundEffects();
    expect(() => {
      sons.rotate();
      sons.linesCleared(4);
      sons.gameOver();
      sons.garbageReceived();
      sons.victory();
    }).not.toThrow();
  });

  it('ne plante pas quand le son est coupé', () => {
    const sons = new SoundEffects();
    sons.toggleMute();
    expect(() => {
      sons.rotate();
      sons.linesCleared(1);
      sons.gameOver();
    }).not.toThrow();
  });
});
