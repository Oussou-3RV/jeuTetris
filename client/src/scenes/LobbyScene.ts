import Phaser from 'phaser';
import { createButton } from '../ui/button';
import { PALETTE } from '../ui/colors';
import { listenToKeys } from '../ui/keyboard';
import { GAME_WIDTH } from '../ui/layout';
import { OnlineClient, type ClientEvent } from '../net/connection';
import { ROOM_CODE_LENGTH, appendCodeChar, isCompleteCode, removeLastCodeChar } from '../ui/roomCode';
import { SCENES } from '../ui/sceneKeys';
import { textStyle } from '../ui/theme';

// Ce que la scène de jeu à deux reçoit du salon.
export type VersusStart = {
  client: OnlineClient;
  seed: number;
  opponent: string;
};

type Mode =
  | { name: 'choose' }
  | { name: 'joining' }
  | { name: 'connecting'; label: string }
  | { name: 'waiting'; code: string }
  | { name: 'error'; message: string };

const CENTER_X = GAME_WIDTH / 2;
const CODE_BOX = 64;
const CODE_GAP = 12;

// Le salon : créer une partie (on reçoit un code à donner à l'autre joueur) ou en rejoindre une avec un code.
export class LobbyScene extends Phaser.Scene {
  private mode: Mode = { name: 'choose' };
  private typedCode = '';
  private pseudo = '';
  private client: OnlineClient | undefined;
  private handedOver = false;
  private objects: Phaser.GameObjects.GameObject[] = [];

  constructor() {
    super(SCENES.lobby);
  }

  create(): void {
    this.pseudo = (this.registry.get('pseudo') as string | undefined) ?? 'Joueur';
    this.mode = { name: 'choose' };
    this.typedCode = '';
    this.client = undefined;
    this.handedOver = false;
    this.objects = [];

    this.add.text(CENTER_X, 80, 'Deux joueurs en ligne', textStyle(36, PALETTE.text, 700)).setOrigin(0.5);

    listenToKeys(this, (event) => this.onKeyDown(event));
    // Si on quitte le salon sans lancer de partie, on ferme la connexion ouverte.
    this.events.once('shutdown', () => {
      if (!this.handedOver) this.client?.close();
    });

    this.render();
  }

  // ---------- Actions ----------

  private createRoom(): void {
    this.connect({ type: 'create', pseudo: this.pseudo }, 'Création de la partie…');
  }

  private joinRoom(): void {
    if (!isCompleteCode(this.typedCode)) return;
    this.connect({ type: 'join', code: this.typedCode, pseudo: this.pseudo }, 'Connexion à la partie…');
  }

  private connect(message: Parameters<OnlineClient['send']>[0], label: string): void {
    this.client?.close();
    const client = new OnlineClient();
    this.client = client;
    client.subscribe((event) => this.onEvent(event));
    this.setMode({ name: 'connecting', label });
    client.send(message);
  }

  private onEvent(event: ClientEvent): void {
    switch (event.type) {
      case 'created':
        this.setMode({ name: 'waiting', code: event.code });
        return;
      case 'start':
        this.startMatch(event.seed, event.opponent);
        return;
      case 'error':
        this.fail(event.message);
        return;
      case 'connectionLost':
        this.fail('Serveur inaccessible. Vérifiez que le serveur est lancé.');
        return;
      default:
        return;
    }
  }

  private startMatch(seed: number, opponent: string): void {
    const client = this.client;
    if (client === undefined) return;
    this.handedOver = true;
    const data: VersusStart = { client, seed, opponent };
    this.scene.start(SCENES.versus, data);
  }

  private fail(message: string): void {
    this.client?.close();
    this.client = undefined;
    this.setMode({ name: 'error', message });
  }

  private backToChoice(): void {
    this.client?.close();
    this.client = undefined;
    this.typedCode = '';
    this.setMode({ name: 'choose' });
  }

  private onKeyDown(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (this.mode.name !== 'joining') return;

    if (event.key === 'Enter') {
      this.joinRoom();
      return;
    }
    if (event.key === 'Backspace') {
      event.preventDefault();
      this.typedCode = removeLastCodeChar(this.typedCode);
    } else {
      this.typedCode = appendCodeChar(this.typedCode, event.key);
    }
    this.render();
  }

  // ---------- Dessin ----------

  private setMode(mode: Mode): void {
    this.mode = mode;
    this.render();
  }

  private render(): void {
    this.objects.forEach((object) => object.destroy());
    this.objects = [];

    switch (this.mode.name) {
      case 'choose':
        return this.renderChoice();
      case 'joining':
        return this.renderJoining();
      case 'connecting':
        return this.renderMessage(this.mode.label, []);
      case 'waiting':
        return this.renderWaiting(this.mode.code);
      case 'error':
        return this.renderMessage(this.mode.message, [['Retour', () => this.backToChoice()]]);
    }
  }

  private renderChoice(): void {
    this.text(150, `Vous jouez sous le pseudo ${this.pseudo}.`, 18, PALETTE.mutedText);
    this.text(
      200,
      'Créez une partie et donnez le code à l\'autre joueur,\nou entrez le code qu\'il vous a donné.',
      18,
      PALETTE.mutedText,
    );
    this.objects.push(
      createButton(this, CENTER_X, 330, 'Créer une partie', () => this.createRoom(), { variant: 'primary' }),
      createButton(this, CENTER_X, 394, 'Rejoindre une partie', () => {
        this.typedCode = '';
        this.setMode({ name: 'joining' });
      }),
      createButton(this, CENTER_X, 458, 'Menu principal', () => this.scene.start(SCENES.menu)),
    );
  }

  private renderJoining(): void {
    this.text(170, 'Code de la partie', 20, PALETTE.text);
    this.drawCodeBoxes(this.typedCode, 230);
    this.text(330, 'Tapez les 4 lettres, puis Entrée', 16, PALETTE.mutedText);

    const ready = isCompleteCode(this.typedCode);
    const join = createButton(this, CENTER_X, 410, 'Rejoindre', () => this.joinRoom(), { variant: 'primary' });
    join.setDimmed(!ready);
    this.objects.push(join, createButton(this, CENTER_X, 474, 'Retour', () => this.backToChoice()));
  }

  private renderWaiting(code: string): void {
    this.text(170, 'Code de la partie', 20, PALETTE.text);
    this.drawCodeBoxes(code, 230);
    this.text(330, "Donnez ce code à l'autre joueur.\nLa partie démarre dès qu'il le saisit.", 18, PALETTE.mutedText);
    this.objects.push(createButton(this, CENTER_X, 450, 'Annuler', () => this.backToChoice()));
  }

  private renderMessage(message: string, buttons: [string, () => void][]): void {
    this.text(260, message, 20, PALETTE.text);
    buttons.forEach(([label, onClick], index) => {
      this.objects.push(createButton(this, CENTER_X, 380 + index * 64, label, onClick));
    });
  }

  // Quatre cases, une par lettre du code.
  private drawCodeBoxes(code: string, y: number): void {
    const total = ROOM_CODE_LENGTH * CODE_BOX + (ROOM_CODE_LENGTH - 1) * CODE_GAP;
    const left = CENTER_X - total / 2;

    for (let index = 0; index < ROOM_CODE_LENGTH; index++) {
      const x = left + index * (CODE_BOX + CODE_GAP) + CODE_BOX / 2;
      const box = this.add
        .rectangle(x, y + CODE_BOX / 2, CODE_BOX, CODE_BOX, PALETTE.panel)
        .setStrokeStyle(2, code[index] === undefined ? PALETTE.border : PALETTE.text);
      const letter = this.add
        .text(x, y + CODE_BOX / 2, code[index] ?? '', textStyle(40, PALETTE.text, 700))
        .setOrigin(0.5);
      this.objects.push(box, letter);
    }
  }

  private text(y: number, content: string, size: number, color: number): void {
    const object = this.add
      .text(CENTER_X, y, content, { ...textStyle(size, color), align: 'center' })
      .setOrigin(0.5, 0);
    this.objects.push(object);
  }
}
