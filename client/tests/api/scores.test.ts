import { afterEach, describe, it, expect, vi } from 'vitest';
import { ApiError, envoyerScore, obtenirClassement } from '../../src/api/scores';

type Call = { url: string; init: RequestInit };

const result = { pseudo: 'Ouss', score: 1200, level: 2, lines: 12 };

const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

// Un faux fetch qui garde les appels reçus et renvoie la réponse choisie.
function fakeFetch(reply: () => Response | Promise<Response>): { fetchFn: typeof fetch; calls: Call[] } {
  const calls: Call[] = [];
  const fetchFn: typeof fetch = async (input, init) => {
    calls.push({ url: String(input), init: init ?? {} });
    return reply();
  };
  return { fetchFn, calls };
}

const entry = (rank: number, pseudo: string, score: number) => ({
  rank,
  pseudo,
  score,
  level: 1,
  lines: 0,
  id: rank,
  playedAt: '2026-12-07T12:00:00.000Z',
});

afterEach(() => {
  vi.useRealTimers();
});

describe('envoyerScore', () => {
  it('envoie le score en JSON avec POST et renvoie le rang', async () => {
    const { fetchFn, calls } = fakeFetch(() => json({ rank: 3, score: entry(3, 'Ouss', 1200) }, 201));

    const rank = await envoyerScore(result, { fetchFn, baseUrl: '' });

    expect(rank).toBe(3);
    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe('/api/scores');
    expect(calls[0]?.init.method).toBe('POST');
    expect(calls[0]?.init.headers).toEqual({ 'Content-Type': 'application/json' });
    expect(JSON.parse(String(calls[0]?.init.body))).toEqual(result);
  });

  it('n\'envoie que les quatre champs attendus par le serveur', async () => {
    const { fetchFn, calls } = fakeFetch(() => json({ rank: 1 }, 201));
    await envoyerScore({ ...result, extra: 'ignoré' } as typeof result, { fetchFn });
    expect(Object.keys(JSON.parse(String(calls[0]?.init.body))).sort()).toEqual(
      ['level', 'lines', 'pseudo', 'score'],
    );
  });

  it('utilise l\'adresse de base donnée', async () => {
    const { fetchFn, calls } = fakeFetch(() => json({ rank: 1 }, 201));
    await envoyerScore(result, { fetchFn, baseUrl: 'https://serveur.example' });
    expect(calls[0]?.url).toBe('https://serveur.example/api/scores');
  });

  it('signale un serveur injoignable', async () => {
    const fetchFn: typeof fetch = async () => {
      throw new TypeError('Failed to fetch');
    };
    await expect(envoyerScore(result, { fetchFn })).rejects.toMatchObject({
      name: 'ApiError',
      kind: 'unreachable',
    });
  });

  it('signale un refus du serveur avec sa raison', async () => {
    const { fetchFn } = fakeFetch(() => json({ error: 'Le pseudo est vide.' }, 400));
    const error = await envoyerScore(result, { fetchFn }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ kind: 'rejected', message: 'Le pseudo est vide.' });
  });

  it('signale une erreur serveur sans explication avec le code HTTP', async () => {
    const { fetchFn } = fakeFetch(() => new Response('<html>oups</html>', { status: 500 }));
    await expect(envoyerScore(result, { fetchFn })).rejects.toMatchObject({
      kind: 'rejected',
      message: 'Erreur 500.',
    });
  });

  it('signale une réponse qui n\'est pas du JSON', async () => {
    const { fetchFn } = fakeFetch(() => new Response('pas du json', { status: 201 }));
    await expect(envoyerScore(result, { fetchFn })).rejects.toMatchObject({ kind: 'invalid' });
  });

  it('signale une réponse sans rang', async () => {
    const { fetchFn } = fakeFetch(() => json({ ok: true }, 201));
    await expect(envoyerScore(result, { fetchFn })).rejects.toMatchObject({ kind: 'invalid' });
  });

  it('signale un rang qui n\'est pas un nombre', async () => {
    const { fetchFn } = fakeFetch(() => json({ rank: '3' }, 201));
    await expect(envoyerScore(result, { fetchFn })).rejects.toMatchObject({ kind: 'invalid' });
  });

  it('abandonne quand le serveur met trop de temps à répondre', async () => {
    vi.useFakeTimers();
    // Ce faux serveur ne répond jamais : seule l'annulation (signal) termine l'appel.
    const fetchFn: typeof fetch = (_input, init) =>
      new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => reject(new DOMException('annulé', 'AbortError')));
      });

    const pending = envoyerScore(result, { fetchFn, timeoutMs: 3000 });
    const outcome = pending.catch((e: unknown) => e);
    await vi.advanceTimersByTimeAsync(3000);

    expect(await outcome).toMatchObject({ kind: 'unreachable' });
  });
});

describe('obtenirClassement', () => {
  it('demande GET /api/scores et renvoie la liste', async () => {
    const { fetchFn, calls } = fakeFetch(() =>
      json({ scores: [entry(1, 'Haut', 900), entry(2, 'Bas', 100)] }),
    );

    const scores = await obtenirClassement({ fetchFn, baseUrl: '' });

    expect(calls[0]?.url).toBe('/api/scores');
    expect(calls[0]?.init.method).toBe('GET');
    expect(scores.map((s) => [s.rank, s.pseudo, s.score])).toEqual([
      [1, 'Haut', 900],
      [2, 'Bas', 100],
    ]);
  });

  it('garde seulement les champs utiles', async () => {
    const { fetchFn } = fakeFetch(() => json({ scores: [entry(1, 'Haut', 900)] }));
    const [first] = await obtenirClassement({ fetchFn });
    expect(Object.keys(first ?? {}).sort()).toEqual(['level', 'lines', 'pseudo', 'rank', 'score']);
  });

  it('renvoie une liste vide quand il n\'y a aucun score', async () => {
    const { fetchFn } = fakeFetch(() => json({ scores: [] }));
    expect(await obtenirClassement({ fetchFn })).toEqual([]);
  });

  it('signale un serveur injoignable', async () => {
    const fetchFn: typeof fetch = async () => {
      throw new TypeError('Failed to fetch');
    };
    await expect(obtenirClassement({ fetchFn })).rejects.toMatchObject({ kind: 'unreachable' });
  });

  it('signale une erreur du serveur', async () => {
    const { fetchFn } = fakeFetch(() => json({ error: 'Erreur interne du serveur.' }, 500));
    await expect(obtenirClassement({ fetchFn })).rejects.toMatchObject({
      kind: 'rejected',
      message: 'Erreur interne du serveur.',
    });
  });

  it.each([
    ['pas de liste', { resultats: [] }],
    ['une liste qui n\'en est pas une', { scores: 'beaucoup' }],
    ['une ligne sans pseudo', { scores: [{ rank: 1, score: 10, level: 1, lines: 0 }] }],
    ['un score en texte', { scores: [{ ...entry(1, 'A', 1), score: '1' }] }],
    ['un tableau seul', [entry(1, 'A', 1)]],
  ])('refuse une réponse mal formée : %s', async (_name, body) => {
    const { fetchFn } = fakeFetch(() => json(body));
    await expect(obtenirClassement({ fetchFn })).rejects.toMatchObject({ kind: 'invalid' });
  });
});
