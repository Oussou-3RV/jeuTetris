export const PSEUDO_MAX_LENGTH = 12;

// Lettres (accents compris), chiffres, espace, tiret et tiret bas.
const ALLOWED_CHAR = /^[\p{L}\p{N}_\- ]$/u;

export function isAllowedChar(key: string): boolean {
  return [...key].length === 1 && ALLOWED_CHAR.test(key);
}

// Ajoute le caractère tapé si c'est permis et s'il reste de la place.
export function appendChar(pseudo: string, key: string): string {
  if (!isAllowedChar(key)) return pseudo;
  if (pseudo.length >= PSEUDO_MAX_LENGTH) return pseudo;
  if (key === ' ' && pseudo === '') return pseudo;
  return pseudo + key;
}

export function removeLastChar(pseudo: string): string {
  return pseudo.slice(0, -1);
}

export function normalizePseudo(pseudo: string): string {
  return pseudo.trim();
}

export function isValidPseudo(pseudo: string): boolean {
  const clean = normalizePseudo(pseudo);
  return clean.length >= 1 && clean.length <= PSEUDO_MAX_LENGTH && [...clean].every(isAllowedChar);
}
