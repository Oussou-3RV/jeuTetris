import Phaser from 'phaser';
import { obtenirClassement, type ScoreEntry } from '../api/scores';
import { createButton, type Button } from '../ui/button';
import { PALETTE } from '../ui/colors';
import { listenToKeys } from '../ui/keyboard';
import { GAME_WIDTH } from '../ui/layout';
import { TOP_SIZE, apiErrorMessage } from '../ui/messages';
import { SCENES } from '../ui/sceneKeys';
import { textStyle } from '../ui/theme';

const TABLE_WIDTH = 380;
const FIRST_ROW_Y = 160;
const ROW_HEIGHT = 34;
const EMPTY_CELL = '-';

type Row = { name: Phaser.GameObjects.Text; score: Phaser.GameObjects.Text };

export class LeaderboardScene extends Phaser.Scene {
  private rows: Row[] = [];
  private noteText!: Phaser.GameObjects.Text;
  private retryButton!: Button;
  // Vrai tant que la scène est affichée : une réponse qui arrive après un retour au menu ne doit rien dessiner.
  private visible = false;

  constructor() {
    super(SCENES.leaderboard);
  }

  create(): void {
    const centerX = GAME_WIDTH / 2;
    this.visible = true;
    this.events.once('shutdown', () => {
      this.visible = false;
    });

    this.add.text(centerX, 80, "Tableau d'honneur", textStyle(40, PALETTE.text, 700)).setOrigin(0.5);
    this.rows = this.createRows(centerX);
    this.noteText = this.add
      .text(centerX, FIRST_ROW_Y + TOP_SIZE * ROW_HEIGHT + 22, '', {
        ...textStyle(16, PALETTE.mutedText),
        align: 'center',
        wordWrap: { width: TABLE_WIDTH },
      })
      .setOrigin(0.5, 0);

    this.retryButton = createButton(this, centerX, 560, 'Réessayer', () => void this.loadScores(), {
      width: 200,
    });
    this.retryButton.setVisible(false);
    createButton(this, centerX, 620, 'Retour', () => this.scene.start(SCENES.menu));

    listenToKeys(this, (event) => {
      if (event.key === 'Escape' || event.key === 'Enter') this.scene.start(SCENES.menu);
    });

    void this.loadScores();
  }

  // Les dix places sont déjà dessinées : le rang est une vraie suite. Les noms et scores arrivent du serveur.
  private createRows(centerX: number): Row[] {
    const left = centerX - TABLE_WIDTH / 2;
    const right = centerX + TABLE_WIDTH / 2;
    const rows: Row[] = [];

    for (let rank = 1; rank <= TOP_SIZE; rank++) {
      const y = FIRST_ROW_Y + (rank - 1) * ROW_HEIGHT;
      const middle = y + ROW_HEIGHT / 2;

      this.add.rectangle(left, y + ROW_HEIGHT, TABLE_WIDTH, 1, PALETTE.gridLine).setOrigin(0, 0);
      this.add.text(left + 8, middle, String(rank), textStyle(18, PALETTE.mutedText)).setOrigin(0, 0.5);
      const name = this.add.text(left + 52, middle, '', textStyle(18, PALETTE.text, 600)).setOrigin(0, 0.5);
      const score = this.add
        .text(right - 8, middle, EMPTY_CELL, textStyle(18, PALETTE.mutedText))
        .setOrigin(1, 0.5);
      rows.push({ name, score });
    }
    return rows;
  }

  private async loadScores(): Promise<void> {
    this.retryButton.setVisible(false);
    this.noteText.setText('Chargement du classement...');

    try {
      const entries = await obtenirClassement();
      if (!this.visible) return;
      this.fillRows(entries);
      this.noteText.setText(
        entries.length === 0 ? "Aucun score pour l'instant. Soyez le premier !" : '',
      );
    } catch (error) {
      if (!this.visible) return;
      this.fillRows([]);
      this.noteText.setText(apiErrorMessage(error, 'classement'));
      this.retryButton.setVisible(true);
    }
  }

  private fillRows(entries: ScoreEntry[]): void {
    this.rows.forEach((row, index) => {
      const entry = entries[index];
      row.name.setText(entry?.pseudo ?? '');
      row.score
        .setText(entry === undefined ? EMPTY_CELL : String(entry.score))
        .setColor(entry === undefined ? '#8a8a8a' : '#f2f2f2');
    });
  }
}
