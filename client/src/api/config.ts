// En développement, Vite renvoie les appels /api vers le serveur (voir vite.config.ts) : adresse vide.
// Pour un client hébergé ailleurs que le serveur, on peut définir VITE_API_URL (ex. https://mon-serveur.example).
const configured: unknown = import.meta.env.VITE_API_URL;

export const API_BASE_URL: string =
  typeof configured === 'string' ? configured.replace(/\/+$/, '') : '';

// Au-delà de ce délai, on considère que le serveur est injoignable.
export const REQUEST_TIMEOUT_MS = 5000;
