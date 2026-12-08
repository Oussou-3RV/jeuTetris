import Phaser from 'phaser';
import { PALETTE, shade, toCss } from './colors';
import { textStyle } from './theme';

export type ButtonVariant = 'primary' | 'secondary';
export type ButtonOptions = { variant?: ButtonVariant; width?: number };

type Look = { fill: number; text: number; stroke: number };
type Looks = { idle: Look; hover: Look; down: Look };
type PointerState = 'idle' | 'hover' | 'down';

const BUTTON_HEIGHT = 50;
const DEFAULT_WIDTH = 280;
const BORDER = 2;
const DIMMED_ALPHA = 0.4;

const PRESSED_FILL = shade(PALETTE.text, -0.28);

// Principal : plein et clair. Secondaire : contour gris, qui se remplit au survol.
const LOOKS: Record<ButtonVariant, Looks> = {
  primary: {
    idle: { fill: PALETTE.text, text: PALETTE.background, stroke: PALETTE.text },
    hover: { fill: shade(PALETTE.text, -0.12), text: PALETTE.background, stroke: PALETTE.text },
    down: { fill: PRESSED_FILL, text: PALETTE.background, stroke: PRESSED_FILL },
  },
  secondary: {
    idle: { fill: PALETTE.background, text: PALETTE.text, stroke: PALETTE.border },
    hover: { fill: PALETTE.text, text: PALETTE.background, stroke: PALETTE.text },
    down: { fill: PRESSED_FILL, text: PALETTE.background, stroke: PRESSED_FILL },
  },
};

// Bouton carré avec du texte. Trois états visibles : repos, survol et appui.
export class Button extends Phaser.GameObjects.Container {
  private readonly background: Phaser.GameObjects.Rectangle;
  private readonly caption: Phaser.GameObjects.Text;
  private readonly looks: Looks;
  private pointerState: PointerState = 'idle';

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    label: string,
    onClick: () => void,
    options: ButtonOptions = {},
  ) {
    super(scene, x, y);
    this.looks = LOOKS[options.variant ?? 'secondary'];

    this.background = scene.add.rectangle(0, 0, options.width ?? DEFAULT_WIDTH, BUTTON_HEIGHT);
    this.caption = scene.add.text(0, 0, label, textStyle(20, PALETTE.text, 600)).setOrigin(0.5);
    this.add([this.background, this.caption]);

    this.background.setInteractive({ useHandCursor: true });
    this.background.on('pointerover', () => this.setPointerState('hover'));
    this.background.on('pointerout', () => this.setPointerState('idle'));
    this.background.on('pointerdown', () => this.setPointerState('down'));
    this.background.on('pointerup', () => {
      const wasPressed = this.pointerState === 'down';
      this.setPointerState('hover');
      if (wasPressed) onClick();
    });

    this.applyLook();
    scene.add.existing(this);
  }

  setLabel(label: string): this {
    this.caption.setText(label);
    return this;
  }

  // Estompe le bouton sans le désactiver : un clic peut quand même expliquer ce qui manque.
  setDimmed(dimmed: boolean): this {
    return this.setAlpha(dimmed ? DIMMED_ALPHA : 1);
  }

  private setPointerState(next: PointerState): void {
    this.pointerState = next;
    this.applyLook();
  }

  private applyLook(): void {
    const look = this.looks[this.pointerState];
    this.background.setFillStyle(look.fill, 1);
    this.background.setStrokeStyle(BORDER, look.stroke);
    this.caption.setColor(toCss(look.text));
  }
}

export function createButton(
  scene: Phaser.Scene,
  x: number,
  y: number,
  label: string,
  onClick: () => void,
  options: ButtonOptions = {},
): Button {
  return new Button(scene, x, y, label, onClick, options);
}
