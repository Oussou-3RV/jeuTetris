import { ApiError } from '../api/scores';

export const TOP_SIZE = 10;

// « 1er », « 2e », « 3e »...
export function ordinal(rank: number): string {
  return rank === 1 ? '1er' : `${rank}e`;
}

export function rankMessage(rank: number): string {
  if (rank === 1) return 'Nouveau meilleur score !';
  if (rank <= TOP_SIZE) return `Vous êtes ${ordinal(rank)} au tableau d'honneur`;
  return `Vous êtes ${ordinal(rank)} au classement`;
}

export type ApiAction = 'envoi' | 'classement';

// Le message montré au joueur : ce qui s'est passé, et si son score est perdu ou non.
export function apiErrorMessage(error: unknown, action: ApiAction): string {
  if (error instanceof ApiError) {
    if (error.kind === 'unreachable') {
      return action === 'envoi'
        ? "Serveur inaccessible. Votre score n'a pas été enregistré."
        : "Serveur inaccessible. Le classement n'a pas pu être chargé.";
    }
    if (error.kind === 'rejected') return `Le serveur a refusé la demande : ${error.message}`;
    return 'Réponse inattendue du serveur.';
  }
  return 'Une erreur inattendue est survenue.';
}
