import { COLUMNS, ROWS, type Cell, type Grid } from './grid';

const isRowFull = (row: Cell[]): boolean => row.every((cell) => cell !== null);

export function findFullRows(grid: Grid): number[] {
  const rows: number[] = [];
  grid.forEach((row, index) => {
    if (isRowFull(row)) rows.push(index);
  });
  return rows;
}

export function clearFullLines(grid: Grid): { grid: Grid; linesCleared: number } {
  const remaining = grid.filter((row) => !isRowFull(row)).map((row) => [...row]);
  const linesCleared = ROWS - remaining.length;
  const emptyRows = Array.from({ length: linesCleared }, () =>
    Array<Cell>(COLUMNS).fill(null),
  );

  return { grid: [...emptyRows, ...remaining], linesCleared };
}