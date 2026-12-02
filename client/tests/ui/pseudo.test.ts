import { describe, it, expect } from 'vitest';
import {
  PSEUDO_MAX_LENGTH,
  appendChar,
  isAllowedChar,
  isValidPseudo,
  normalizePseudo,
  removeLastChar,
} from '../../src/ui/pseudo';

describe('isAllowedChar', () => {
  it.each(['a', 'Z', '7', 'é', 'ç', '_', '-', ' '])('accepte "%s"', (key) => {
    expect(isAllowedChar(key)).toBe(true);
  });

  it.each(['Enter', 'Backspace', 'Shift', '', '@', '!', '😀', 'ab'])('refuse "%s"', (key) => {
    expect(isAllowedChar(key)).toBe(false);
  });
});

describe('appendChar', () => {
  it('ajoute un caractère permis', () => {
    expect(appendChar('Ous', 'm')).toBe('Ousm');
  });

  it('ignore une touche non permise', () => {
    expect(appendChar('Ous', 'Enter')).toBe('Ous');
    expect(appendChar('Ous', '@')).toBe('Ous');
  });

  it('refuse de dépasser la longueur maximale', () => {
    const plein = 'a'.repeat(PSEUDO_MAX_LENGTH);
    expect(appendChar(plein, 'b')).toBe(plein);
  });

  it('refuse un espace au début', () => {
    expect(appendChar('', ' ')).toBe('');
    expect(appendChar('a', ' ')).toBe('a ');
  });
});

describe('removeLastChar', () => {
  it('enlève le dernier caractère', () => {
    expect(removeLastChar('Ouss')).toBe('Ous');
  });

  it('ne plante pas sur un pseudo vide', () => {
    expect(removeLastChar('')).toBe('');
  });
});

describe('normalizePseudo', () => {
  it('enlève les espaces autour', () => {
    expect(normalizePseudo('  Ouss  ')).toBe('Ouss');
  });
});

describe('isValidPseudo', () => {
  it('accepte un pseudo normal', () => {
    expect(isValidPseudo('Ouss')).toBe(true);
    expect(isValidPseudo('Joueur_1')).toBe(true);
    expect(isValidPseudo('Éloïse')).toBe(true);
  });

  it('refuse un pseudo vide ou fait seulement d\'espaces', () => {
    expect(isValidPseudo('')).toBe(false);
    expect(isValidPseudo('   ')).toBe(false);
  });

  it('refuse un pseudo trop long', () => {
    expect(isValidPseudo('a'.repeat(PSEUDO_MAX_LENGTH + 1))).toBe(false);
    expect(isValidPseudo('a'.repeat(PSEUDO_MAX_LENGTH))).toBe(true);
  });

  it('refuse les caractères interdits', () => {
    expect(isValidPseudo('<script>')).toBe(false);
  });
});
