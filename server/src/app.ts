import cors from 'cors';
import express, { type ErrorRequestHandler, type Express } from 'express';
import type { DatabaseSync } from 'node:sqlite';
import { DEFAULT_TOP_SIZE, insertScore, rankOf, topScores } from './database.js';
import { validateScoreInput } from './validation.js';

export const DEFAULT_CLIENT_ORIGIN = 'http://localhost:5173';
const MAX_BODY_SIZE = '2kb';

export type AppOptions = {
  // Adresses du client autorisées à appeler l'API depuis un navigateur (CORS).
  clientOrigins?: string[];
};

function statusOf(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null || !('status' in error)) return undefined;
  const { status } = error;
  return typeof status === 'number' ? status : undefined;
}

// Erreurs de lecture de la requête (JSON mal formé, corps trop gros) : c'est la faute du client, pas du serveur.
const handleErrors: ErrorRequestHandler = (error, _req, res, _next) => {
  const status = statusOf(error);
  if (status !== undefined && status >= 400 && status < 500) {
    const message = status === 413 ? 'Requête trop volumineuse.' : 'Requête illisible : JSON invalide.';
    res.status(status).json({ error: message });
    return;
  }
  console.error(error);
  res.status(500).json({ error: 'Erreur interne du serveur.' });
};

export function createApp(db: DatabaseSync, options: AppOptions = {}): Express {
  const app = express();
  app.use(cors({ origin: options.clientOrigins ?? [DEFAULT_CLIENT_ORIGIN] }));
  app.use(express.json({ limit: MAX_BODY_SIZE }));

  app.get('/api/scores', (_req, res) => {
    res.json({ scores: topScores(db, DEFAULT_TOP_SIZE) });
  });

  app.post('/api/scores', (req, res) => {
    const validation = validateScoreInput(req.body);
    if (!validation.ok) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const stored = insertScore(db, validation.value);
    res.status(201).json({ rank: rankOf(db, stored), score: stored });
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Route inconnue.' });
  });
  app.use(handleErrors);

  return app;
}
