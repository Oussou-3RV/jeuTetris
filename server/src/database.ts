import { DatabaseSync } from 'node:sqlite';
import type { ScoreInput } from './validation.js';

export const DEFAULT_TOP_SIZE = 10;

export type StoredScore = ScoreInput & {
  id: number;
  playedAt: string;
};

export type RankedScore = StoredScore & { rank: number };

// Ouvre (ou crée) la base. Avec ':memory:' la base disparaît à la fermeture : pratique pour les tests.
export function openDatabase(path: string = ':memory:'): DatabaseSync {
  const db = new DatabaseSync(path);
  db.exec(`
    CREATE TABLE IF NOT EXISTS scores (
      id        INTEGER PRIMARY KEY AUTOINCREMENT,
      pseudo    TEXT    NOT NULL,
      score     INTEGER NOT NULL,
      level     INTEGER NOT NULL,
      lines     INTEGER NOT NULL,
      played_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    );
    CREATE INDEX IF NOT EXISTS idx_scores_ranking ON scores (score DESC, id ASC);
  `);
  return db;
}

function readNumber(row: Record<string, unknown>, column: string): number {
  const value = row[column];
  if (typeof value !== 'number') throw new TypeError(`La colonne « ${column} » devrait être un nombre.`);
  return value;
}

function readText(row: Record<string, unknown>, column: string): string {
  const value = row[column];
  if (typeof value !== 'string') throw new TypeError(`La colonne « ${column} » devrait être du texte.`);
  return value;
}

function toStoredScore(row: Record<string, unknown>): StoredScore {
  return {
    id: readNumber(row, 'id'),
    pseudo: readText(row, 'pseudo'),
    score: readNumber(row, 'score'),
    level: readNumber(row, 'level'),
    lines: readNumber(row, 'lines'),
    playedAt: readText(row, 'played_at'),
  };
}

const SELECT_COLUMNS = 'id, pseudo, score, level, lines, played_at';

export function insertScore(db: DatabaseSync, input: ScoreInput): StoredScore {
  const result = db
    .prepare('INSERT INTO scores (pseudo, score, level, lines) VALUES (?, ?, ?, ?)')
    .run(input.pseudo, input.score, input.level, input.lines);
  const id = Number(result.lastInsertRowid);

  const row = db.prepare(`SELECT ${SELECT_COLUMNS} FROM scores WHERE id = ?`).get(id);
  if (row === undefined) throw new Error(`Le score ${id} vient d'être inséré mais reste introuvable.`);
  return toStoredScore(row);
}

// Les meilleurs scores d'abord. À score égal, celui qui est arrivé en premier passe devant.
export function topScores(db: DatabaseSync, limit: number = DEFAULT_TOP_SIZE): RankedScore[] {
  const rows = db
    .prepare(`SELECT ${SELECT_COLUMNS} FROM scores ORDER BY score DESC, id ASC LIMIT ?`)
    .all(limit);
  return rows.map((row, index) => ({ ...toStoredScore(row), rank: index + 1 }));
}

// Place d'un score enregistré : 1 + le nombre de scores qui passent devant lui.
export function rankOf(db: DatabaseSync, stored: StoredScore): number {
  const row = db
    .prepare('SELECT COUNT(*) AS ahead FROM scores WHERE score > ? OR (score = ? AND id < ?)')
    .get(stored.score, stored.score, stored.id);
  if (row === undefined) throw new Error('Le calcul du rang n\'a rien renvoyé.');
  return readNumber(row, 'ahead') + 1;
}
