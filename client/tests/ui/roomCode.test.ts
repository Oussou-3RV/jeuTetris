import { describe, it, expect } from 'vitest';
import { ROOM_CODE_LENGTH, appendCodeChar, isCompleteCode, removeLastCodeChar } from '../../src/ui/roomCode';

describe('code de partie', () => {
  it('a 4 lettres', () => {
    expect(ROOM_CODE_LENGTH).toBe(4);
  });

  it('ajoute une lettre en majuscule', () => {
    expect(appendCodeChar('', 'a')).toBe('A');
    expect(appendCodeChar('AB', 'C')).toBe('ABC');
  });

  it.each(['1', ' ', '-', 'Enter', 'Backspace', 'é', ''])('refuse la touche %j', (key) => {
    expect(appendCodeChar('AB', key)).toBe('AB');
  });

  it('refuse une 5e lettre', () => {
    expect(appendCodeChar('ABCD', 'E')).toBe('ABCD');
  });

  it('efface la dernière lettre', () => {
    expect(removeLastCodeChar('ABC')).toBe('AB');
    expect(removeLastCodeChar('')).toBe('');
  });

  it('reconnaît un code complet', () => {
    expect(isCompleteCode('ABCD')).toBe(true);
    expect(isCompleteCode('ABC')).toBe(false);
    expect(isCompleteCode('abcd')).toBe(false);
    expect(isCompleteCode('AB1D')).toBe(false);
  });
});
