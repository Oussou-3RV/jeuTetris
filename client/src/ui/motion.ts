// Les personnes qui ont réglé leur système sur « réduire les animations » ne voient pas le titre tomber.
export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
