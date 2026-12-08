import Phaser from 'phaser';
import { envoyerScore } from '../api/scores';
import { createButton, type Button } from '../ui/button';
import { PALETTE } from '../ui/colors';
import type { GameResult } from '../ui/gameResult';
import { listenToKeys } from '../ui/keyboard';
import { GAME_WIDTH } from '../ui/layout';
import { apiErrorMessage, rankMessage } from '../ui/messages';
import { SCENES } from '../ui/sceneKeys';
import { textStyle } from '../ui/theme';

const EMPTY_RESULT: GameResult = { pseudo: '', score: 0, level: 1, lines: 0 };

export class GameOverScene extends Phaser.Scene {
  private result: GameResult = EMPTY_RESULT;
  private statusText!: Phaser.GameObjects.Text;
  private retryButton!: Button;
  // Vrai tant que la scène est affichée : une réponse du serveur qui arrive trop tard ne doit rien dessiner.
  private visible = false;

  constructor() {
    super(SCENES.gameOver);
  }

  init(data: Partial<GameResult>): void {
    this.result = { ...EMPTY_RESULT, ...data };
  }

  create(): void {
    const centerX = GAME_WIDTH / 2;
    const { pseudo, score, level, lines } = this.result;
    this.visible = true;
    this.events.once('shutdown', () => {
      this.visible = false;
    });

    this.add.text(centerX, 110, 'Fin de partie', textStyle(52, PALETTE.text, 700)).setOrigin(0.5);
    this.add.text(centerX, 176, pseudo, textStyle(24, PALETTE.mutedText)).setOrigin(0.5);
    this.add.text(centerX, 240, 'Score', textStyle(18, PALETTE.mutedText)).setOrigin(0.5);
    this.add.text(centerX, 300, String(score), textStyle(80, PALETTE.text, 700)).setOrigin(0.5);
    this.add
      .text(
        centerX,
        366,
        `${lines} ligne${lines > 1 ? 's' : ''} au niveau ${level}`,
        textStyle(20, PALETTE.text),
      )
      .setOrigin(0.5);

    this.statusText = this.add
      .text(centerX, 412, '', { ...textStyle(18, PALETTE.mutedText), align: 'center' })
      .setOrigin(0.5);
    this.retryButton = createButton(this, centerX, 462, 'Réessayer', () => void this.submitScore(), {
      width: 200,
    });
    this.retryButton.setVisible(false);

    createButton(this, centerX, 540, 'Rejouer', () => this.replay(), { variant: 'primary' });
    createButton(this, centerX, 604, 'Menu principal', () => this.scene.start(SCENES.menu));
    this.add
      .text(centerX, 656, 'Entrée pour rejouer, Échap pour le menu', textStyle(15, PALETTE.mutedText))
      .setOrigin(0.5);

    listenToKeys(this, (event) => {
      if (event.key === 'Enter') this.replay();
      if (event.key === 'Escape') this.scene.start(SCENES.menu);
    });

    void this.submitScore();
  }

  // Le jeu reste jouable si le serveur ne répond pas : on affiche le problème et on propose de réessayer.
  private async submitScore(): Promise<void> {
    if (this.result.score === 0) {
      this.statusText.setText('Aucun point : rien à enregistrer.');
      return;
    }

    this.retryButton.setVisible(false);
    this.statusText.setText('Enregistrement du score...').setColor('#8a8a8a');

    try {
      const rank = await envoyerScore(this.result);
      if (!this.visible) return;
      this.statusText.setText(rankMessage(rank)).setColor('#f2f2f2');
    } catch (error) {
      if (!this.visible) return;
      this.statusText.setText(apiErrorMessage(error, 'envoi')).setColor('#8a8a8a');
      this.retryButton.setVisible(true);
    }
  }

  private replay(): void {
    this.scene.start(SCENES.game);
  }
}
