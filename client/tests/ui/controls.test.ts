import { describe, it, expect } from 'vitest';
import { actionForKey, isRepeatable } from '../../src/ui/controls';

describe('actionForKey', () => {
  it.each([
    ['ArrowLeft', 'left'],
    ['ArrowRight', 'right'],
    ['ArrowUp', 'rotate'],
    ['ArrowDown', 'softDrop'],
    [' ', 'hardDrop'],
    ['Escape', 'pause'],
    ['p', 'pause'],
    ['m', 'mute'],
  ])('la touche "%s" donne l\'action %s', (key, action) => {
    expect(actionForKey(key)).toBe(action);
  });

  it('accepte aussi les touches a, d, w, s', () => {
    expect(actionForKey('a')).toBe('left');
    expect(actionForKey('d')).toBe('right');
    expect(actionForKey('w')).toBe('rotate');
    expect(actionForKey('s')).toBe('softDrop');
  });

  it('ne tient pas compte des majuscules', () => {
    expect(actionForKey('P')).toBe('pause');
    expect(actionForKey('M')).toBe('mute');
    expect(actionForKey('A')).toBe('left');
  });

  it('ignore les autres touches', () => {
    expect(actionForKey('x')).toBeUndefined();
    expect(actionForKey('Enter')).toBeUndefined();
    expect(actionForKey('constructor')).toBeUndefined();
  });
});

describe('isRepeatable', () => {
  it('permet de répéter les déplacements et la descente', () => {
    expect(isRepeatable('left')).toBe(true);
    expect(isRepeatable('right')).toBe(true);
    expect(isRepeatable('softDrop')).toBe(true);
  });

  it('ne répète pas la rotation, la chute instantanée, la pause ni le son', () => {
    expect(isRepeatable('rotate')).toBe(false);
    expect(isRepeatable('hardDrop')).toBe(false);
    expect(isRepeatable('pause')).toBe(false);
    expect(isRepeatable('mute')).toBe(false);
  });
});
