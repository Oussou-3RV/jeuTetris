// Règles d'un score reçu. On ne fait pas confiance au client : tout est revérifié ici.
export const PSEUDO_MAX_LENGTH = 12;
export const MAX_SCORE = 9_999_999;
export const MAX_LINES = 9_999;

// Mêmes caractères permis que dans le client : lettres (accents compris), chiffres, espace, - et _.
const PSEUDO_PATTERN = /^[\p{L}\p{N}_\- ]+$/u;

export type ScoreInput = {
  pseudo: string;
  score: number;
  level: number;
  lines: number;
};

export type Validation<T> = { ok: true; value: T } | { ok: false; error: string };

// Même formule que le jeu : on monte d'un niveau toutes les 10 lignes.
export function levelForLines(lines: number): number {
  return 1 + Math.floor(lines / 10);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readInteger(
  body: Record<string, unknown>,
  field: string,
  min: number,
  max: number,
): Validation<number> {
  const value = body[field];
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    return { ok: false, error: `Le champ « ${field} » doit être un nombre entier.` };
  }
  if (value < min || value > max) {
    return { ok: false, error: `Le champ « ${field} » doit être entre ${min} et ${max}.` };
  }
  return { ok: true, value };
}

function readPseudo(body: Record<string, unknown>): Validation<string> {
  const raw = body.pseudo;
  if (typeof raw !== 'string') {
    return { ok: false, error: 'Le champ « pseudo » doit être du texte.' };
  }
  const pseudo = raw.trim();
  if (pseudo.length < 1 || pseudo.length > PSEUDO_MAX_LENGTH) {
    return { ok: false, error: `Le pseudo doit avoir de 1 à ${PSEUDO_MAX_LENGTH} caractères.` };
  }
  if (!PSEUDO_PATTERN.test(pseudo)) {
    return {
      ok: false,
      error: 'Le pseudo ne peut contenir que des lettres, des chiffres, des espaces, - et _.',
    };
  }
  return { ok: true, value: pseudo };
}

export function validateScoreInput(body: unknown): Validation<ScoreInput> {
  if (!isRecord(body)) {
    return { ok: false, error: 'Le corps de la requête doit être un objet JSON.' };
  }

  const pseudo = readPseudo(body);
  if (!pseudo.ok) return pseudo;
  const score = readInteger(body, 'score', 0, MAX_SCORE);
  if (!score.ok) return score;
  const lines = readInteger(body, 'lines', 0, MAX_LINES);
  if (!lines.ok) return lines;
  const level = readInteger(body, 'level', 1, levelForLines(MAX_LINES));
  if (!level.ok) return level;

  if (level.value !== levelForLines(lines.value)) {
    return { ok: false, error: 'Le niveau ne correspond pas au nombre de lignes.' };
  }

  return {
    ok: true,
    value: { pseudo: pseudo.value, score: score.value, level: level.value, lines: lines.value },
  };
}
