import { normalizeRoomCode, type ClientMessage, type ServerMessage } from './protocol.js';

export type PlayerId = string;
export type Outgoing = { to: PlayerId; message: ServerMessage };

type Seat = { id: PlayerId; pseudo: string };
type Room = { code: string; seats: Seat[]; started: boolean };

const CODE_LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
const MAX_CODE_TRIES = 50;

function randomCode(): string {
  return Array.from({ length: 4 }, () => CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)]).join('');
}

function randomSeed(): number {
  return Math.floor(Math.random() * 2 ** 32);
}

export type RoomManagerOptions = {
  // Remplaçables pour les tests : le hasard rendrait les résultats imprévisibles.
  newCode?: () => string;
  newSeed?: () => number;
};

// Gère les parties à deux : qui est dans quelle partie, et à qui transmettre chaque message.
// Cette classe ne connaît pas les sockets : elle reçoit un message et renvoie la liste des
// messages à envoyer (« Outgoing »). C'est ce qui permet de la tester sans réseau.
export class RoomManager {
  private readonly rooms = new Map<string, Room>();
  private readonly roomOfPlayer = new Map<PlayerId, Room>();
  private readonly newCode: () => string;
  private readonly newSeed: () => number;

  constructor(options: RoomManagerOptions = {}) {
    this.newCode = options.newCode ?? randomCode;
    this.newSeed = options.newSeed ?? randomSeed;
  }

  get roomCount(): number {
    return this.rooms.size;
  }

  handle(player: PlayerId, message: ClientMessage): Outgoing[] {
    switch (message.type) {
      case 'create':
        return this.create(player, message.pseudo);
      case 'join':
        return this.join(player, message.code, message.pseudo);
      case 'state':
        return this.relay(player, {
          type: 'opponentState',
          rows: message.rows,
          score: message.score,
          lines: message.lines,
        });
      case 'attack':
        return this.relay(player, { type: 'garbage', lines: message.lines, hole: message.hole });
      case 'gameOver':
        return this.finish(player);
    }
  }

  // Un joueur est parti (onglet fermé, réseau coupé) : l'adversaire gagne.
  disconnect(player: PlayerId): Outgoing[] {
    const room = this.roomOfPlayer.get(player);
    if (room === undefined) return [];

    const others = room.seats.filter((seat) => seat.id !== player);
    const outgoing: Outgoing[] = room.started
      ? others.map((seat) => ({ to: seat.id, message: { type: 'result', won: true, reason: 'disconnect' } }))
      : [];
    this.removeRoom(room);
    return outgoing;
  }

  private create(player: PlayerId, pseudo: string): Outgoing[] {
    if (this.roomOfPlayer.has(player)) return [this.error(player, 'Vous êtes déjà dans une partie.')];

    const code = this.uniqueCode();
    if (code === undefined) return [this.error(player, 'Impossible de créer une partie, réessayez.')];

    const room: Room = { code, seats: [{ id: player, pseudo }], started: false };
    this.rooms.set(code, room);
    this.roomOfPlayer.set(player, room);
    return [{ to: player, message: { type: 'created', code } }];
  }

  private join(player: PlayerId, rawCode: string, pseudo: string): Outgoing[] {
    if (this.roomOfPlayer.has(player)) return [this.error(player, 'Vous êtes déjà dans une partie.')];

    const code = normalizeRoomCode(rawCode);
    const room = code === undefined ? undefined : this.rooms.get(code);
    if (room === undefined) return [this.error(player, 'Partie introuvable. Vérifiez le code.')];
    const [host] = room.seats;
    if (room.started || room.seats.length >= 2 || host === undefined) {
      return [this.error(player, 'Cette partie est déjà complète.')];
    }

    room.seats.push({ id: player, pseudo });
    room.started = true;
    this.roomOfPlayer.set(player, room);

    const seed = this.newSeed();
    return [
      { to: host.id, message: { type: 'start', seed, you: 0, opponent: pseudo } },
      { to: player, message: { type: 'start', seed, you: 1, opponent: host.pseudo } },
    ];
  }

  private relay(player: PlayerId, message: ServerMessage): Outgoing[] {
    const room = this.roomOfPlayer.get(player);
    if (room === undefined || !room.started) return [];
    return room.seats.filter((seat) => seat.id !== player).map((seat) => ({ to: seat.id, message }));
  }

  private finish(loser: PlayerId): Outgoing[] {
    const room = this.roomOfPlayer.get(loser);
    if (room === undefined || !room.started) return [];

    const outgoing: Outgoing[] = room.seats.map((seat) => ({
      to: seat.id,
      message: { type: 'result', won: seat.id !== loser, reason: 'gameOver' },
    }));
    this.removeRoom(room);
    return outgoing;
  }

  private removeRoom(room: Room): void {
    this.rooms.delete(room.code);
    room.seats.forEach((seat) => this.roomOfPlayer.delete(seat.id));
  }

  private uniqueCode(): string | undefined {
    for (let attempt = 0; attempt < MAX_CODE_TRIES; attempt++) {
      const code = this.newCode();
      if (!this.rooms.has(code)) return code;
    }
    return undefined;
  }

  private error(to: PlayerId, message: string): Outgoing {
    return { to, message: { type: 'error', message } };
  }
}
