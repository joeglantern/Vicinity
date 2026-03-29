import type { FastifyInstance } from 'fastify';
import type { WebSocket } from '@fastify/websocket';
import { WSMessageType, type WSMessage } from '../types/index.js';
import { logger } from '../lib/logger.js';

const registry = new Map<string, WebSocket>();

export async function signalingRoutes(fastify: FastifyInstance) {
  fastify.get('/ws/signal', { websocket: true }, (socket, request) => {
    const url = new URL(request.url, `http://${request.headers.host}`);
    const userId = url.searchParams.get('userId');

    if (!userId) {
      socket.send(JSON.stringify({ type: 'ERROR', data: 'userId query param required' }));
      socket.close();
      return;
    }

    registry.set(userId, socket);
    logger.info({ userId }, 'WS client connected');

    // Broadcast user online status
    broadcast(
      { type: WSMessageType.USER_ONLINE, fromUserId: userId },
      userId
    );

    socket.on('message', (raw) => {
      let message: WSMessage;
      try {
        message = JSON.parse(raw.toString()) as WSMessage;
      } catch {
        logger.warn({ userId }, 'Invalid WS message received');
        return;
      }

      handleMessage(userId, message);
    });

    socket.on('close', () => {
      registry.delete(userId);
      logger.info({ userId }, 'WS client disconnected');

      // Notify all connected sockets that user went offline
      broadcast({ type: WSMessageType.USER_OFFLINE, fromUserId: userId });
    });

    socket.on('error', (err) => {
      logger.error({ userId, err }, 'WS socket error');
      registry.delete(userId);
    });
  });
}

function handleMessage(fromUserId: string, message: WSMessage) {
  switch (message.type) {
    case WSMessageType.PING: {
      const senderSocket = registry.get(fromUserId);
      senderSocket?.send(JSON.stringify({ type: WSMessageType.PONG }));
      break;
    }

    case WSMessageType.PTT_START:
    case WSMessageType.PTT_STOP:
    case WSMessageType.AUDIO_CHUNK: {
      if (!message.toUserId) {
        logger.warn({ fromUserId, type: message.type }, 'No toUserId in relay message');
        return;
      }
      const targetSocket = registry.get(message.toUserId);
      if (targetSocket && targetSocket.readyState === targetSocket.OPEN) {
        targetSocket.send(
          JSON.stringify({ ...message, fromUserId })
        );
      } else {
        logger.warn({ fromUserId, toUserId: message.toUserId }, 'Target user not connected');
      }
      break;
    }

    default:
      logger.warn({ fromUserId, type: message.type }, 'Unknown WS message type');
  }
}

function broadcast(message: WSMessage, excludeUserId?: string) {
  const payload = JSON.stringify(message);
  for (const [id, socket] of registry.entries()) {
    if (id !== excludeUserId && socket.readyState === socket.OPEN) {
      socket.send(payload);
    }
  }
}
