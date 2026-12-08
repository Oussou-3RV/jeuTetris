import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, it, expect } from 'vitest';
import type { DatabaseSync } from 'node:sqlite';
import { insertScore, openDatabase, rankOf, topScores } from '../src/database.js';

let db: DatabaseSync;

beforeEach(() => {
  db = openDatabase(':memory:');
});

afterEach(() => {
  db.close();
});

const entry = (pseudo: string, score: number) => ({
  pseudo,
  score,
  level: 1,
  lines: 0,
});

describe('openDatabase', () => {
  it('crée une table vide', () => {
    expect(topScores(db)).toEqual([]);
  });

  it('peut être ouverte deux fois sans erreur (la table existe déjà)', () => {
    const dir = mkdtempSync(join(tmpdir(), 'tetris-db-'));
    try {
      const path = join(dir, 'scores.db');
      openDatabase(path).close();
      expect(() => openDatabase(path).close()).not.toThrow();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it('garde les scores après la fermeture de la base (redémarrage du serveur)', () => {
    const dir = mkdtempSync(join(tmpdir(), 'tetris-db-'));
    try {
      const path = join(dir, 'scores.db');
      const first = openDatabase(path);
      insertScore(first, entry('Ouss', 500));
      first.close();

      const second = openDatabase(path);
      expect(topScores(second).map((s) => s.pseudo)).toEqual(['Ouss']);
      second.close();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe('insertScore', () => {
  it('renvoie le score enregistré avec un id et une date', () => {
    const stored = insertScore(db, { pseudo: 'Ouss', score: 1200, level: 2, lines: 12 });
    expect(stored).toMatchObject({ pseudo: 'Ouss', score: 1200, level: 2, lines: 12 });
    expect(stored.id).toBeGreaterThan(0);
    expect(stored.playedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
  });

  it('donne un id différent à chaque score', () => {
    const a = insertScore(db, entry('A', 1));
    const b = insertScore(db, entry('B', 1));
    expect(b.id).toBeGreaterThan(a.id);
  });

  it('accepte deux scores identiques du même joueur', () => {
    insertScore(db, entry('A', 100));
    insertScore(db, entry('A', 100));
    expect(topScores(db)).toHaveLength(2);
  });

  it('stocke un pseudo avec des guillemets sans casser la requête', () => {
    const stored = insertScore(db, entry("l'as\"; DROP TABLE scores;--", 5));
    expect(stored.pseudo).toBe("l'as\"; DROP TABLE scores;--");
    expect(topScores(db)).toHaveLength(1);
  });
});

describe('topScores', () => {
  it('trie du plus grand score au plus petit, avec le rang', () => {
    insertScore(db, entry('Bas', 100));
    insertScore(db, entry('Haut', 900));
    insertScore(db, entry('Milieu', 500));

    const top = topScores(db);
    expect(top.map((s) => [s.rank, s.pseudo])).toEqual([
      [1, 'Haut'],
      [2, 'Milieu'],
      [3, 'Bas'],
    ]);
  });

  it('met devant le score arrivé en premier quand il y a égalité', () => {
    insertScore(db, entry('Premier', 300));
    insertScore(db, entry('Second', 300));
    expect(topScores(db).map((s) => s.pseudo)).toEqual(['Premier', 'Second']);
  });

  it('se limite à 10 scores par défaut', () => {
    for (let i = 1; i <= 12; i++) insertScore(db, entry(`J${i}`, i * 10));
    const top = topScores(db);
    expect(top).toHaveLength(10);
    expect(top[0]?.score).toBe(120);
    expect(top[9]?.score).toBe(30);
  });

  it('respecte une limite donnée', () => {
    for (let i = 1; i <= 5; i++) insertScore(db, entry(`J${i}`, i));
    expect(topScores(db, 3)).toHaveLength(3);
  });
});

describe('rankOf', () => {
  it('donne la place 1 au premier score', () => {
    const stored = insertScore(db, entry('Seul', 10));
    expect(rankOf(db, stored)).toBe(1);
  });

  it('compte les scores qui passent devant', () => {
    insertScore(db, entry('A', 900));
    insertScore(db, entry('B', 500));
    const stored = insertScore(db, entry('C', 700));
    expect(rankOf(db, stored)).toBe(2);
  });

  it('place un nouveau score après les égalités déjà enregistrées', () => {
    insertScore(db, entry('A', 300));
    const stored = insertScore(db, entry('B', 300));
    expect(rankOf(db, stored)).toBe(2);
  });

  it('donne un rang cohérent avec le classement, même au-delà du top 10', () => {
    for (let i = 1; i <= 12; i++) insertScore(db, entry(`J${i}`, 1000 + i));
    const last = insertScore(db, entry('Dernier', 1));
    expect(rankOf(db, last)).toBe(13);
  });
});
