import { describe, it, expect } from 'vitest';
import { ApiError } from '../../src/api/scores';
import { apiErrorMessage, ordinal, rankMessage } from '../../src/ui/messages';

describe('ordinal', () => {
  it('écrit « 1er » pour la première place', () => {
    expect(ordinal(1)).toBe('1er');
  });

  it('écrit « 2e », « 3e », « 10e », « 21e » pour les autres', () => {
    expect(ordinal(2)).toBe('2e');
    expect(ordinal(3)).toBe('3e');
    expect(ordinal(10)).toBe('10e');
    expect(ordinal(21)).toBe('21e');
  });
});

describe('rankMessage', () => {
  it('félicite le meilleur score', () => {
    expect(rankMessage(1)).toBe('Nouveau meilleur score !');
  });

  it('annonce le tableau d\'honneur pour les places 2 à 10', () => {
    expect(rankMessage(2)).toBe("Vous êtes 2e au tableau d'honneur");
    expect(rankMessage(10)).toBe("Vous êtes 10e au tableau d'honneur");
  });

  it('annonce simplement la place au-delà du top 10', () => {
    expect(rankMessage(11)).toBe('Vous êtes 11e au classement');
  });
});

describe('apiErrorMessage', () => {
  it('dit que le score n\'a pas été enregistré quand le serveur est injoignable', () => {
    const message = apiErrorMessage(new ApiError('unreachable', 'x'), 'envoi');
    expect(message).toContain('inaccessible');
    expect(message).toContain("pas été enregistré");
  });

  it('dit que le classement n\'a pas pu être chargé quand le serveur est injoignable', () => {
    const message = apiErrorMessage(new ApiError('unreachable', 'x'), 'classement');
    expect(message).toContain('inaccessible');
    expect(message).toContain('classement');
  });

  it('reprend la raison donnée par le serveur quand il refuse', () => {
    const message = apiErrorMessage(new ApiError('rejected', 'Le pseudo est vide.'), 'envoi');
    expect(message).toContain('Le pseudo est vide.');
  });

  it('parle d\'une réponse inattendue quand elle est incompréhensible', () => {
    expect(apiErrorMessage(new ApiError('invalid', 'x'), 'classement')).toContain('inattendue');
  });

  it('gère aussi une erreur qui ne vient pas de l\'API', () => {
    expect(apiErrorMessage(new Error('boum'), 'envoi')).toContain('inattendue');
  });
});
