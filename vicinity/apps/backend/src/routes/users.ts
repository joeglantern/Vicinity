import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { supabase } from '../lib/supabase.js';
import { logger } from '../lib/logger.js';

const UpdateUserSchema = z.object({
  is_online: z.boolean().optional(),
  username: z.string().min(1).max(50).optional(),
  avatar_url: z.string().url().nullable().optional(),
});

export async function userRoutes(fastify: FastifyInstance) {
  fastify.get<{ Params: { id: string } }>('/api/users/:id', async (request, reply) => {
    const { id } = request.params;

    const { data, error } = await supabase
      .from('users')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      logger.error({ error }, 'Failed to fetch user');
      return reply.status(404).send({ data: null, error: 'User not found' });
    }

    return reply.send({ data, error: null });
  });

  fastify.patch<{ Params: { id: string } }>('/api/users/:id', async (request, reply) => {
    const { id } = request.params;

    const parsed = UpdateUserSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ data: null, error: parsed.error.flatten() });
    }

    const { data, error } = await supabase
      .from('users')
      .update(parsed.data)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      logger.error({ error }, 'Failed to update user');
      return reply.status(500).send({ data: null, error: 'Failed to update user' });
    }

    return reply.send({ data, error: null });
  });
}
