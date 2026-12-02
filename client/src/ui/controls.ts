export type GameAction = 'left' | 'right' | 'rotate' | 'softDrop' | 'hardDrop' | 'pause' | 'mute';

const ACTION_BY_KEY = new Map<string, GameAction>([
  ['ArrowLeft', 'left'],
  ['ArrowRight', 'right'],
  ['ArrowUp', 'rotate'],
  ['ArrowDown', 'softDrop'],
  [' ', 'hardDrop'],
  ['Escape', 'pause'],
  ['a', 'left'],
  ['d', 'right'],
  ['w', 'rotate'],
  ['s', 'softDrop'],
  ['p', 'pause'],
  ['m', 'mute'],
]);

// Seules ces actions se répètent quand on garde la touche enfoncée.
const REPEATABLE_ACTIONS: readonly GameAction[] = ['left', 'right', 'softDrop'];

export function actionForKey(key: string): GameAction | undefined {
  const normalized = key.length === 1 ? key.toLowerCase() : key;
  return ACTION_BY_KEY.get(normalized);
}

export function isRepeatable(action: GameAction): boolean {
  return REPEATABLE_ACTIONS.includes(action);
}
