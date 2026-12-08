import type { GameResult } from '../ui/gameResult';
import { API_BASE_URL, REQUEST_TIMEOUT_MS } from './config';

export type ScoreEntry = {
  rank: number;
  pseudo: string;
  score: number;
  level: number;
  lines: number;
};

// unreachable : pas de réponse. rejected : le serveur a dit non. invalid : réponse incompréhensible.
export type ApiErrorKind = 'unreachable' | 'rejected' | 'invalid';

export class ApiError extends Error {
  readonly kind: ApiErrorKind;

  constructor(kind: ApiErrorKind, message: string) {
    super(message);
    this.name = 'ApiError';
    this.kind = kind;
  }
}

// Réglages pour les tests : un faux fetch, une autre adresse, un autre délai.
export type ApiOptions = {
  fetchFn?: typeof fetch;
  baseUrl?: string;
  timeoutMs?: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isScoreEntry(value: unknown): value is ScoreEntry {
  return (
    isRecord(value) &&
    typeof value.rank === 'number' &&
    typeof value.pseudo === 'string' &&
    typeof value.score === 'number' &&
    typeof value.level === 'number' &&
    typeof value.lines === 'number'
  );
}

async function send(path: string, init: RequestInit, options: ApiOptions): Promise<Response> {
  const fetchFn = options.fetchFn ?? fetch;
  const url = `${options.baseUrl ?? API_BASE_URL}${path}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? REQUEST_TIMEOUT_MS);

  try {
    return await fetchFn(url, { ...init, signal: controller.signal });
  } catch {
    throw new ApiError('unreachable', 'Le serveur ne répond pas.');
  } finally {
    clearTimeout(timer);
  }
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json();
  } catch {
    throw new ApiError('invalid', 'La réponse du serveur n\'est pas du JSON.');
  }
}

// Le serveur explique ses refus dans { error }. Sans explication, on garde le code HTTP.
async function rejection(response: Response): Promise<ApiError> {
  const body = await readJson(response).catch(() => undefined);
  const reason = isRecord(body) && typeof body.error === 'string' ? body.error : `Erreur ${response.status}.`;
  return new ApiError('rejected', reason);
}

// Envoie le score de la partie et renvoie le rang obtenu (1 = meilleur).
export async function envoyerScore(result: GameResult, options: ApiOptions = {}): Promise<number> {
  const response = await send(
    '/api/scores',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        pseudo: result.pseudo,
        score: result.score,
        level: result.level,
        lines: result.lines,
      }),
    },
    options,
  );
  if (!response.ok) throw await rejection(response);

  const body = await readJson(response);
  if (!isRecord(body) || typeof body.rank !== 'number') {
    throw new ApiError('invalid', 'La réponse du serveur ne contient pas de rang.');
  }
  return body.rank;
}

// Renvoie les meilleurs scores, du premier au dernier.
export async function obtenirClassement(options: ApiOptions = {}): Promise<ScoreEntry[]> {
  const response = await send('/api/scores', { method: 'GET' }, options);
  if (!response.ok) throw await rejection(response);

  const body = await readJson(response);
  if (!isRecord(body) || !Array.isArray(body.scores) || !body.scores.every(isScoreEntry)) {
    throw new ApiError('invalid', 'Le classement reçu est mal formé.');
  }
  return body.scores.map(({ rank, pseudo, score, level, lines }) => ({ rank, pseudo, score, level, lines }));
}
