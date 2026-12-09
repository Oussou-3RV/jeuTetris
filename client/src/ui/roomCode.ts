export const ROOM_CODE_LENGTH = 4;

// Le code d'une partie : 4 lettres. On accepte les minuscules et on les met en majuscules.
export function appendCodeChar(code: string, key: string): string {
  if (code.length >= ROOM_CODE_LENGTH) return code;
  if (!/^[a-zA-Z]$/.test(key)) return code;
  return code + key.toUpperCase();
}

export function removeLastCodeChar(code: string): string {
  return code.slice(0, -1);
}

export function isCompleteCode(code: string): boolean {
  return /^[A-Z]{4}$/.test(code);
}
