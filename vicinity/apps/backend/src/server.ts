import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import websocket from '@fastify/websocket';
import { scanRoutes } from './routes/scan.js';
import { userRoutes } from './routes/users.js';
import { groupRoutes } from './routes/groups.js';
import { signalingRoutes } from './ws/signaling.js';
import { logger } from './lib/logger.js';

const PORT = parseInt(process.env.PORT ?? '3000', 10);
const CORS_ORIGIN = process.env.CORS_ORIGIN ?? '*';

const fastify = Fastify({ logger: false });

async function bootstrap() {
  await fastify.register(cors, {
    origin: CORS_ORIGIN,
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  await fastify.register(websocket);

  await fastify.register(scanRoutes);
  await fastify.register(userRoutes);
  await fastify.register(groupRoutes);
  await fastify.register(signalingRoutes);

  fastify.get('/healthz', async () => ({ status: 'ok' }));

  await fastify.listen({ port: PORT, host: '0.0.0.0' });
  logger.info({ port: PORT }, 'Vicinity backend started');
}

async function gracefulShutdown(signal: string) {
  logger.info({ signal }, 'Shutting down gracefully');
  await fastify.close();
  process.exit(0);
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

bootstrap().catch((err) => {
  logger.error(err, 'Failed to start server');
  process.exit(1);
});
