import { WSMessageType, type WSMessage } from '../types';
import { WS_URL } from './constants';

type MessageHandler = (message: WSMessage) => void;

class WSManager {
  private socket: WebSocket | null = null;
  private userId: string | null = null;
  private handlers = new Map<WSMessageType, Set<MessageHandler>>();
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private shouldReconnect = false;

  connect(userId: string) {
    if (this.socket?.readyState === WebSocket.OPEN && this.userId === userId) return;

    this.userId = userId;
    this.shouldReconnect = true;
    this.createSocket();
  }

  private createSocket() {
    if (!this.userId) return;

    const url = `${WS_URL}?userId=${encodeURIComponent(this.userId)}`;
    this.socket = new WebSocket(url);

    this.socket.onopen = () => {
      console.log('[WS] Connected');
      this.send({ type: WSMessageType.PING });
    };

    this.socket.onmessage = (event) => {
      try {
        const message: WSMessage = JSON.parse(event.data as string);
        const handlerSet = this.handlers.get(message.type);
        if (handlerSet) {
          handlerSet.forEach((h) => h(message));
        }
      } catch {
        console.warn('[WS] Failed to parse message');
      }
    };

    this.socket.onclose = () => {
      console.log('[WS] Disconnected');
      if (this.shouldReconnect) {
        this.reconnectTimer = setTimeout(() => this.createSocket(), 3000);
      }
    };

    this.socket.onerror = (err) => {
      console.error('[WS] Error', err);
    };
  }

  disconnect() {
    this.shouldReconnect = false;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.socket?.close();
    this.socket = null;
    this.userId = null;
  }

  send(message: WSMessage) {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(message));
    } else {
      console.warn('[WS] Cannot send, socket not open');
    }
  }

  onMessage(type: WSMessageType, handler: MessageHandler): () => void {
    if (!this.handlers.has(type)) {
      this.handlers.set(type, new Set());
    }
    this.handlers.get(type)!.add(handler);

    // Return unsubscribe function
    return () => {
      this.handlers.get(type)?.delete(handler);
    };
  }

  isConnected(): boolean {
    return this.socket?.readyState === WebSocket.OPEN;
  }
}

export const wsManager = new WSManager();
