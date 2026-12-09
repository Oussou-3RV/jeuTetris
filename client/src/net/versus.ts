import type { Game } from '../game/game';
import { COLUMNS, type Grid } from '../game/grid';
import { garbageForLines } from '../game/scoring';
import { decodeSnapshot, encodeSnapshot } from '../game/snapshot';
import type { ClientMessage, MatchEnd, ServerMessage } from './protocol';

export type Opponent = { pseudo: string; grid: Grid | undefined; score: number; lines: number };
export type MatchResult = { won: boolean; reason: MatchEnd };

// Ce dont le match a besoin pour parler à l'autre joueur : un simple envoi de message.
export type Send = (message: ClientMessage) => void;

// Relie une partie locale (Game) à l'adversaire. Elle ne dessine rien et ne connaît pas le WebSocket :
// elle reçoit une fonction d'envoi, donc elle se teste sans réseau.
export class VersusMatch {
  readonly opponent: Opponent;
  private readonly game: Game;
  private readonly send: Send;
  private readonly random: () => number;
  private matchResult: MatchResult | undefined;

  constructor(game: Game, send: Send, opponentPseudo: string, random: () => number = Math.random) {
    this.game = game;
    this.send = send;
    this.random = random;
    this.opponent = { pseudo: opponentPseudo, grid: undefined, score: 0, lines: 0 };
  }

  get result(): MatchResult | undefined {
    return this.matchResult;
  }

  get isOver(): boolean {
    return this.matchResult !== undefined;
  }

  // Exécute une action du joueur (déplacement, gravité...) puis prévient l'adversaire :
  // lignes grises si des lignes sont éliminées, fin de partie si la grille est pleine, état de la grille.
  perform(action: () => void): void {
    if (this.isOver) return;

    const linesBefore = this.game.lines;
    const wasOver = this.game.status === 'gameOver';

    action();

    const cleared = this.game.lines - linesBefore;
    const garbage = garbageForLines(cleared);
    if (garbage > 0) {
      this.send({ type: 'attack', lines: garbage, hole: Math.floor(this.random() * COLUMNS) });
    }
    this.finishTurn(wasOver);
  }

  // Un message du serveur. Renvoie vrai quand l'adversaire vient d'envoyer des lignes grises.
  receive(message: ServerMessage): boolean {
    switch (message.type) {
      case 'opponentState': {
        const grid = decodeSnapshot(message.rows);
        if (grid !== undefined) Object.assign(this.opponent, { grid, score: message.score, lines: message.lines });
        return false;
      }
      case 'garbage': {
        const wasOver = this.game.status === 'gameOver';
        this.game.receiveGarbage(message.lines, message.hole);
        this.finishTurn(wasOver);
        return true;
      }
      case 'result':
        this.matchResult = { won: message.won, reason: message.reason };
        return false;
      default:
        return false;
    }
  }

  private finishTurn(wasOver: boolean): void {
    if (!wasOver && this.game.status === 'gameOver') this.send({ type: 'gameOver' });
    this.send({
      type: 'state',
      rows: encodeSnapshot(this.game.grid, this.game.status === 'gameOver' ? undefined : this.game.current),
      score: this.game.score,
      lines: this.game.lines,
    });
  }
}
