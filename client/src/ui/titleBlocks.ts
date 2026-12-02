// Le titre du menu est dessiné avec des blocs : chaque lettre est une grille de 5 x 5 cases.
const GLYPH_SIZE = 5;
const LETTER_GAP = 1;

const GLYPHS: Readonly<Record<string, readonly string[]>> = {
  T: ['11111', '00100', '00100', '00100', '00100'],
  E: ['11111', '10000', '11110', '10000', '11111'],
  R: ['11110', '10001', '11110', '10010', '10001'],
  I: ['11111', '00100', '00100', '00100', '11111'],
  S: ['01111', '10000', '01110', '00001', '11110'],
};

export type TitleCell = {
  col: number;
  row: number;
  // Numéro de la lettre dans le mot (0 pour la première).
  letter: number;
};

export const TITLE_HEIGHT_IN_CELLS = GLYPH_SIZE;

export function titleWidthInCells(word: string): number {
  return word.length * GLYPH_SIZE + (word.length - 1) * LETTER_GAP;
}

// Liste des cases pleines du mot, repérées par colonne et rangée.
export function titleCells(word: string): TitleCell[] {
  const cells: TitleCell[] = [];

  [...word].forEach((char, letter) => {
    const glyph = GLYPHS[char];
    if (glyph === undefined) throw new RangeError(`Lettre non dessinée : ${char}`);

    const offset = letter * (GLYPH_SIZE + LETTER_GAP);
    glyph.forEach((line, row) => {
      [...line].forEach((value, col) => {
        if (value === '1') cells.push({ col: offset + col, row, letter });
      });
    });
  });

  return cells;
}
