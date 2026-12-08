import request from 'supertest';
import { beforeEach, describe, it, expect, vi } from 'vitest';
import type { Express } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { createApp } from '../src/app.js';
import { insertScore, openDatabase, topScores } from '../src/database.js';

let db: DatabaseSync;
let app: Express;

beforeEach(() => {
  db = openDatabase(':memory:');
  app = createApp(db);
});

const body = (pseudo: string, score: number) => ({ pseudo, score, level: 1, lines: 0 });

describe('POST /api/scores', () => {
  it('enregistre un score et renvoie le rang', async () => {
    const response = await request(app)
      .post('/api/scores')
      .send({ pseudo: 'Ouss', score: 1200, level: 2, lines: 12 });

    expect(response.status).toBe(201);
    expect(response.body.rank).toBe(1);
    expect(response.body.score).toMatchObject({ pseudo: 'Ouss', score: 1200, level: 2, lines: 12 });
    expect(topScores(db)).toHaveLength(1);
  });

  it('renvoie le bon rang quand il y a déjà des scores', async () => {
    insertScore(db, { ...body('A', 900) });
    insertScore(db, { ...body('B', 100) });

    const response = await request(app).post('/api/scores').send(body('C', 500));
    expect(response.status).toBe(201);
    expect(response.body.rank).toBe(2);
  });

  it('nettoie le pseudo avant de l\'enregistrer', async () => {
    const response = await request(app).post('/api/scores').send(body('  Ouss ', 10));
    expect(response.body.score.pseudo).toBe('Ouss');
  });

  it.each([
    ['pseudo vide', { pseudo: '', score: 10, level: 1, lines: 0 }],
    ['score négatif', { pseudo: 'A', score: -1, level: 1, lines: 0 }],
    ['score en texte', { pseudo: 'A', score: '10', level: 1, lines: 0 }],
    ['score énorme', { pseudo: 'A', score: 10 ** 12, level: 1, lines: 0 }],
    ['niveau incohérent', { pseudo: 'A', score: 10, level: 9, lines: 0 }],
    ['objet vide', {}],
  ])('refuse avec 400 : %s', async (_name, payload) => {
    const response = await request(app).post('/api/scores').send(payload);
    expect(response.status).toBe(400);
    expect(response.body.error).toBeTypeOf('string');
    expect(topScores(db)).toHaveLength(0);
  });

  it('refuse un JSON mal formé avec 400', async () => {
    const response = await request(app)
      .post('/api/scores')
      .set('Content-Type', 'application/json')
      .send('{"pseudo": "Ouss", ');
    expect(response.status).toBe(400);
    expect(response.body.error).toBeTypeOf('string');
  });

  it('refuse un corps qui n\'est pas du JSON', async () => {
    const response = await request(app)
      .post('/api/scores')
      .set('Content-Type', 'text/plain')
      .send('pseudo=Ouss');
    expect(response.status).toBe(400);
  });

  it('refuse un corps trop volumineux avec 413', async () => {
    const response = await request(app)
      .post('/api/scores')
      .send({ ...body('A', 1), bruit: 'x'.repeat(5000) });
    expect(response.status).toBe(413);
  });
});

describe('GET /api/scores', () => {
  it('renvoie une liste vide au départ', async () => {
    const response = await request(app).get('/api/scores');
    expect(response.status).toBe(200);
    expect(response.body).toEqual({ scores: [] });
  });

  it('renvoie les scores triés, avec leur rang', async () => {
    await request(app).post('/api/scores').send(body('Bas', 100));
    await request(app).post('/api/scores').send(body('Haut', 900));
    await request(app).post('/api/scores').send(body('Milieu', 500));

    const response = await request(app).get('/api/scores');
    const scores = response.body.scores as { rank: number; pseudo: string; score: number }[];
    expect(scores.map((s) => [s.rank, s.pseudo, s.score])).toEqual([
      [1, 'Haut', 900],
      [2, 'Milieu', 500],
      [3, 'Bas', 100],
    ]);
  });

  it('ne renvoie que les 10 meilleurs', async () => {
    for (let i = 1; i <= 13; i++) await request(app).post('/api/scores').send(body(`J${i}`, i * 10));

    const response = await request(app).get('/api/scores');
    expect(response.body.scores).toHaveLength(10);
    expect(response.body.scores[0].score).toBe(130);
    expect(response.body.scores[9].score).toBe(40);
  });

  it('donne à chaque score les champs attendus par le client', async () => {
    await request(app).post('/api/scores').send({ pseudo: 'Ouss', score: 300, level: 1, lines: 3 });
    const response = await request(app).get('/api/scores');
    expect(Object.keys(response.body.scores[0]).sort()).toEqual(
      ['id', 'level', 'lines', 'playedAt', 'pseudo', 'rank', 'score'].sort(),
    );
  });
});

describe('routes inconnues', () => {
  it('répond 404 en JSON sous /api', async () => {
    const response = await request(app).get('/api/inconnu');
    expect(response.status).toBe(404);
    expect(response.body.error).toBeTypeOf('string');
  });

  it('refuse les méthodes non prévues sur /api/scores', async () => {
    const response = await request(app).delete('/api/scores');
    expect(response.status).toBe(404);
  });
});

describe('CORS', () => {
  it('autorise l\'adresse du client par défaut', async () => {
    const response = await request(app).get('/api/scores').set('Origin', 'http://localhost:5173');
    expect(response.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  it('n\'autorise pas une autre adresse', async () => {
    const response = await request(app).get('/api/scores').set('Origin', 'http://site-inconnu.example');
    expect(response.headers['access-control-allow-origin']).toBeUndefined();
  });

  it('accepte une adresse configurée', async () => {
    const custom = createApp(db, { clientOrigins: ['https://tetris.example'] });
    const response = await request(custom).get('/api/scores').set('Origin', 'https://tetris.example');
    expect(response.headers['access-control-allow-origin']).toBe('https://tetris.example');
  });

  it('répond à la requête préliminaire (OPTIONS) du navigateur', async () => {
    const response = await request(app)
      .options('/api/scores')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST')
      .set('Access-Control-Request-Headers', 'content-type');
    expect(response.status).toBe(204);
    expect(response.headers['access-control-allow-methods']).toContain('POST');
  });
});

describe('erreur interne', () => {
  it('répond 500 sans montrer les détails quand la base est inutilisable', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    db.close();

    const response = await request(app).get('/api/scores');

    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'Erreur interne du serveur.' });
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });
});
