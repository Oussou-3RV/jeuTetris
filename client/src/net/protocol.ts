import { COLUMNS, ROWS } from '../game/grid';

// Les messages échangés avec le serveur, en JSON (même format que server/src/protocol.ts).

export type ClientMessage =
  | { type: 'create'; pseudo: string }
  | { type: 'join'; code: string; pseudo: string }
  | { type: 'state'; rows: string[]; score: number; lines: number }
  | { type: 'attack'; lines: number; hole: number }
  | { type: 'gameOver' };

export type MatchEnd = 'gameOver' | 'disconnect';

export type ServerMessage =
  | { type: 'created'; code: string }
  | { type: 'start'; seed: number; you: 0 | 1; opponent: string }
  | { type: 'opponentState'; rows: string[]; score: number; lines: number }
  | { type: 'garbage'; lines: number; hole: number }
  | { type: 'result'; won: boolean; reason: MatchEnd }
  | { type: 'error'; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isRows(value: unknown): value is string[] {
  return Array.isArray(value) && value.length === ROWS && value.every((row) => typeof row === 'string');
}

// Lit un message du serveur. Renvoie undefined s'il n'a pas la forme attendue.
export function parseServerMessage(raw: unknown): ServerMessage | undefined {
  if (typeof raw !== 'string') return undefined;

  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return undefined;
  }
  if (!isRecord(data)) return undefined;

  switch (data.type) {
    case 'created':
      return typeof data.code === 'string' ? { type: 'created', code: data.code } : undefined;
    case 'start': {
      const { seed, you, opponent } = data;
      if (!isCount(seed) || (you !== 0 && you !== 1) || typeof opponent !== 'string') return undefined;
      return { type: 'start', seed, you, opponent };
    }
    case 'opponentState': {
      const { rows, score, lines } = data;
      if (!isRows(rows) || !isCount(score) || !isCount(lines)) return undefined;
      return { type: 'opponentState', rows, score, lines };
    }
    case 'garbage': {
      const { lines, hole } = data;
      if (!isCount(lines) || !isCount(hole) || hole >= COLUMNS) return undefined;
      return { type: 'garbage', lines, hole };
    }
    case 'result': {
      const { won, reason } = data;
      if (typeof won !== 'boolean' || (reason !== 'gameOver' && reason !== 'disconnect')) return undefined;
      return { type: 'result', won, reason };
    }
    case 'error':
      return typeof data.message === 'string' ? { type: 'error', message: data.message } : undefined;
    default:
      return undefined;
  }
}
