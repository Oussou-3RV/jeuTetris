type Tone = {
  frequency: number;
  start: number;
  duration: number;
  wave?: OscillatorType;
  volume?: number;
};

// Petits sons générés par le navigateur (Web Audio) : aucun fichier audio à charger.
export class SoundEffects {
  private context: AudioContext | null = null;
  private muted = false;

  get isMuted(): boolean {
    return this.muted;
  }

  // Retourne le nouvel état : true = son coupé.
  toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  rotate(): void {
    this.play([{ frequency: 520, start: 0, duration: 0.05, wave: 'square', volume: 0.05 }]);
  }

  // Plus on élimine de lignes, plus la suite de notes est longue.
  linesCleared(count: number): void {
    const notes = [523, 659, 784, 1047, 1319];
    const tones = notes.slice(0, Math.min(count + 1, notes.length)).map((frequency, index) => ({
      frequency,
      start: index * 0.08,
      duration: 0.12,
      wave: 'triangle' as const,
      volume: 0.12,
    }));
    this.play(tones);
  }

  gameOver(): void {
    const notes = [392, 330, 262, 196];
    this.play(
      notes.map((frequency, index) => ({
        frequency,
        start: index * 0.18,
        duration: 0.26,
        wave: 'sawtooth' as const,
        volume: 0.1,
      })),
    );
  }

  // Des lignes grises arrivent de l'adversaire : un son grave et court.
  garbageReceived(): void {
    this.play([{ frequency: 110, start: 0, duration: 0.18, wave: 'sawtooth', volume: 0.12 }]);
  }

  victory(): void {
    const notes = [523, 659, 784, 1047];
    this.play(
      notes.map((frequency, index) => ({
        frequency,
        start: index * 0.12,
        duration: 0.2,
        wave: 'triangle' as const,
        volume: 0.12,
      })),
    );
  }

  private play(tones: Tone[]): void {
    if (this.muted) return;
    const context = this.getContext();
    if (context === null) return;

    const now = context.currentTime;
    for (const tone of tones) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const start = now + tone.start;
      const end = start + tone.duration;

      oscillator.type = tone.wave ?? 'square';
      oscillator.frequency.setValueAtTime(tone.frequency, start);
      gain.gain.setValueAtTime(tone.volume ?? 0.1, start);
      gain.gain.exponentialRampToValueAtTime(0.0001, end);

      oscillator.connect(gain).connect(context.destination);
      oscillator.start(start);
      oscillator.stop(end);
    }
  }

  // Le navigateur n'autorise le son qu'après une action du joueur : on crée le contexte au premier son.
  private getContext(): AudioContext | null {
    if (typeof AudioContext === 'undefined') return null;
    if (this.context === null) this.context = new AudioContext();
    if (this.context.state === 'suspended') void this.context.resume();
    return this.context;
  }
}

export const sound = new SoundEffects();
