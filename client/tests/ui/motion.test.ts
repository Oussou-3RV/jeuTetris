import { afterEach, describe, it, expect, vi } from 'vitest';
import { prefersReducedMotion } from '../../src/ui/motion';

afterEach(() => {
  vi.unstubAllGlobals();
});

const stubWindow = (matches: boolean) => {
  vi.stubGlobal('window', { matchMedia: () => ({ matches }) });
};

describe('prefersReducedMotion', () => {
  it('est vrai quand le système demande moins d\'animations', () => {
    stubWindow(true);
    expect(prefersReducedMotion()).toBe(true);
  });

  it('est faux sinon', () => {
    stubWindow(false);
    expect(prefersReducedMotion()).toBe(false);
  });

  it('interroge la bonne option du navigateur', () => {
    const matchMedia = vi.fn(() => ({ matches: false }));
    vi.stubGlobal('window', { matchMedia });
    prefersReducedMotion();
    expect(matchMedia).toHaveBeenCalledWith('(prefers-reduced-motion: reduce)');
  });

  it('est faux hors du navigateur', () => {
    expect(prefersReducedMotion()).toBe(false);
  });

  it('est faux si le navigateur ne connaît pas matchMedia', () => {
    vi.stubGlobal('window', {});
    expect(prefersReducedMotion()).toBe(false);
  });
});
