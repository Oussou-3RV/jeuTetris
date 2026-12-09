import { socketUrl } from './config';
import { parseServerMessage, type ClientMessage, type ServerMessage } from './protocol';

// Ce que le client sait faire avec une connexion. Le vrai WebSocket du navigateur est branché
// dans `browserSocket` ; les tests donnent une fausse connexion, sans réseau.
export type Socket = {
  send(data: string): void;
  close(): void;
  onopen: (() => void) | null;
  onmessage: ((event: { data: unknown }) => void) | null;
  onclose: (() => void) | null;
  onerror: (() => void) | null;
};

export type SocketFactory = (url: string) => Socket;

export function browserSocket(url: string): Socket {
  const ws = new WebSocket(url);
  const socket: Socket = {
    send: (data) => ws.send(data),
    close: () => ws.close(),
    onopen: null,
    onmessage: null,
    onclose: null,
    onerror: null,
  };
  ws.onopen = () => socket.onopen?.();
  ws.onmessage = (event) => socket.onmessage?.({ data: event.data });
  ws.onclose = () => socket.onclose?.();
  ws.onerror = () => socket.onerror?.();
  return socket;
}

// Les messages du serveur, plus un événement quand la connexion tombe.
export type ClientEvent = ServerMessage | { type: 'connectionLost' };
export type Listener = (event: ClientEvent) => void;

// Une connexion à la partie à deux. Les scènes s'abonnent avec `subscribe` (patron Observateur) :
// elles n'ont pas à connaître le WebSocket.
export class OnlineClient {
  private readonly listeners = new Set<Listener>();
  private readonly waiting: string[] = [];
  private socket: Socket | null = null;
  private opened = false;
  private closedByUs = false;
  private readonly factory: SocketFactory;
  private readonly url: string;

  constructor(factory: SocketFactory = browserSocket, url: string = socketUrl()) {
    this.factory = factory;
    this.url = url;
  }

  get isOpen(): boolean {
    return this.opened;
  }

  subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  // Les messages envoyés avant l'ouverture attendent, puis partent dans l'ordre.
  send(message: ClientMessage): void {
    const socket = this.ensureSocket();
    const text = JSON.stringify(message);
    if (this.opened) socket.send(text);
    else this.waiting.push(text);
  }

  close(): void {
    this.closedByUs = true;
    this.waiting.length = 0;
    this.listeners.clear();
    this.socket?.close();
    this.socket = null;
    this.opened = false;
  }

  private ensureSocket(): Socket {
    if (this.socket !== null) return this.socket;

    const socket = this.factory(this.url);
    socket.onopen = () => {
      this.opened = true;
      this.waiting.splice(0).forEach((text) => socket.send(text));
    };
    socket.onmessage = (event) => {
      const message = parseServerMessage(event.data);
      if (message !== undefined) this.emit(message);
    };
    socket.onclose = () => this.lose();
    socket.onerror = () => this.lose();
    this.socket = socket;
    return socket;
  }

  // Erreur et fermeture arrivent souvent ensemble : on ne prévient qu'une fois.
  private lose(): void {
    if (this.closedByUs || this.socket === null) return;
    this.socket = null;
    this.opened = false;
    this.emit({ type: 'connectionLost' });
  }

  private emit(event: ClientEvent): void {
    [...this.listeners].forEach((listener) => listener(event));
  }
}
