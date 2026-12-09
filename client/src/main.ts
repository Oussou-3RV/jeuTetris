import '@fontsource-variable/bricolage-grotesque';
import './style.css';
import Phaser from 'phaser';
import { GameOverScene } from './scenes/GameOverScene';
import { GameScene } from './scenes/GameScene';
import { GoodbyeScene } from './scenes/GoodbyeScene';
import { LeaderboardScene } from './scenes/LeaderboardScene';
import { LobbyScene } from './scenes/LobbyScene';
import { MenuScene } from './scenes/MenuScene';
import { OnlineGameScene } from './scenes/OnlineGameScene';
import { PALETTE, toCss } from './ui/colors';
import { GAME_HEIGHT, GAME_WIDTH } from './ui/layout';
import { FONT_NAME } from './ui/theme';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'app',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: toCss(PALETTE.background),
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [
    MenuScene,
    GameScene,
    LobbyScene,
    OnlineGameScene,
    GameOverScene,
    LeaderboardScene,
    GoodbyeScene,
  ],
};

// Phaser dessine le texte une seule fois : il faut que la police soit chargée avant de lancer le jeu.
// Si elle tarde trop (ou échoue), on démarre quand même avec la police de secours.
const FONT_TIMEOUT_MS = 2000;

async function waitForFont(): Promise<void> {
  const loading = Promise.all([
    document.fonts.load(`500 20px "${FONT_NAME}"`, 'Éàç'),
    document.fonts.load(`700 20px "${FONT_NAME}"`, 'Éàç'),
  ]).catch(() => undefined);
  const timeout = new Promise<void>((resolve) => setTimeout(resolve, FONT_TIMEOUT_MS));
  await Promise.race([loading, timeout]);
}

void waitForFont().then(() => new Phaser.Game(config));
