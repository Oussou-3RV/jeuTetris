// Adresse du serveur de parties à deux. Par défaut : la même que celle de la page, chemin /ws.
// En développement, Vite renvoie /ws vers le serveur (voir vite.config.ts).
// Pour un client hébergé ailleurs, on peut définir VITE_WS_URL (ex. wss://mon-serveur.example/ws).
const configured: unknown = import.meta.env.VITE_WS_URL;

type PageLocation = { protocol: string; host: string };

export function socketUrl(
  page: PageLocation = window.location,
  override: unknown = configured,
): string {
  if (typeof override === 'string' && override !== '') return override;
  const scheme = page.protocol === 'https:' ? 'wss' : 'ws';
  return `${scheme}://${page.host}/ws`;
}
