import { COLUMNS_COUNT, GRID_ROWS_COUNT } from './gridSize.js';
import { MAX_LINES, MAX_SCORE, validatePseudo } from './validation.js';

// Les messages échangés par WebSocket, en JSON. Les types sont recopiés côté client (client/src/net/protocol.ts).

export type ClientMessage =
  | { type: 'create'; pseudo: string }
  | { type: 'join'; code: string; pseudo: string }
  | { type: 'state'; rows: string[]; score: number; lines: number }
  | { type: 'attack'; lines: number; hole: number }
  | { type: 'gameOver' };

export type ServerMessage =
  | { type: 'created'; code: string }
  | { type: 'start'; seed: number; you: 0 | 1; opponent: string }
  | { type: 'opponentState'; rows: string[]; score: number; lines: number }
  | { type: 'garbage'; lines: number; hole: number }
  | { type: 'result'; won: boolean; reason: 'gameOver' | 'disconnect' }
  | { type: 'error'; message: string };

export const ROOM_CODE_LENGTH = 4;
export const MAX_ATTACK_LINES = 4;

// « . » case vide, « G » ligne grise, et les 7 lettres des pièces.
const SNAPSHOT_ROW = new RegExp(`^[.GIOTSZJL]{${COLUMNS_COUNT}}$`);
const ROOM_CODE = new RegExp(`^[A-Z]{${ROOM_CODE_LENGTH}}$`);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isIntegerBetween(value: unknown, min: number, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max;
}

function isSnapshot(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.length === GRID_ROWS_COUNT &&
    value.every((row) => typeof row === 'string' && SNAPSHOT_ROW.test(row))
  );
}

export function normalizeRoomCode(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const code = raw.trim().toUpperCase();
  return ROOM_CODE.test(code) ? code : undefined;
}

// Lit un message reçu d'un joueur. Renvoie undefined s'il est illisible ou ne respecte pas le format :
// on ne fait pas confiance à ce que le réseau apporte.
export function parseClientMessage(raw: string): ClientMessage | undefined {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return undefined;
  }
  if (!isRecord(data)) return undefined;

  switch (data.type) {
    case 'create': {
      const pseudo = validatePseudo(data.pseudo);
      return pseudo.ok ? { type: 'create', pseudo: pseudo.value } : undefined;
    }
    case 'join': {
      const pseudo = validatePseudo(data.pseudo);
      const code = normalizeRoomCode(data.code);
      return pseudo.ok && code !== undefined ? { type: 'join', code, pseudo: pseudo.value } : undefined;
    }
    case 'state': {
      const { rows, score, lines } = data;
      if (!isSnapshot(rows)) return undefined;
      if (!isIntegerBetween(score, 0, MAX_SCORE) || !isIntegerBetween(lines, 0, MAX_LINES)) return undefined;
      return { type: 'state', rows, score, lines };
    }
    case 'attack': {
      const { lines, hole } = data;
      if (!isIntegerBetween(lines, 1, MAX_ATTACK_LINES) || !isIntegerBetween(hole, 0, COLUMNS_COUNT - 1)) {
        return undefined;
      }
      return { type: 'attack', lines, hole };
    }
    case 'gameOver':
      return { type: 'gameOver' };
    default:
      return undefined;
  }
}
