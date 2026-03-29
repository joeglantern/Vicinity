import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { supabase } from '../lib/supabase.js';
import { logger } from '../lib/logger.js';

const CreateGroupSchema = z.object({
  name: z.string().min(1).max(100),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  radius_m: z.number().positive().default(50),
});

export async function groupRoutes(fastify: FastifyInstance) {
  fastify.post('/api/groups', async (request, reply) => {
    const parsed = CreateGroupSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ data: null, error: parsed.error.flatten() });
    }

    const { name, lat, lng, radius_m } = parsed.data;

    const { data, error } = await supabase
      .from('groups')
      .insert({
        name,
        center: `SRID=4326;POINT(${lng} ${lat})`,
        radius_m,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      logger.error({ error }, 'Failed to create group');
      return reply.status(500).send({ data: null, error: 'Failed to create group' });
    }

    return reply.status(201).send({ data, error: null });
  });

  fastify.get('/api/groups', async (request, reply) => {
    const { data, error } = await supabase
      .from('groups')
      .select('*, group_members(count)')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) {
      logger.error({ error }, 'Failed to fetch groups');
      return reply.status(500).send({ data: null, error: 'Failed to fetch groups' });
    }

    return reply.send({ data, error: null });
  });

  fastify.post<{ Params: { id: string }; Body: { userId: string } }>(
    '/api/groups/:id/join',
    async (request, reply) => {
      const { id } = request.params;
      const { userId } = request.body ?? {};

      if (!userId) {
        return reply.status(400).send({ data: null, error: 'userId is required' });
      }

      // Verify group exists
      const { data: group, error: groupError } = await supabase
        .from('groups')
        .select('*')
        .eq('id', id)
        .eq('is_active', true)
        .single();

      if (groupError || !group) {
        return reply.status(404).send({ data: null, error: 'Group not found' });
      }

      const { data, error } = await supabase
        .from('group_members')
        .upsert({ group_id: id, user_id: userId }, { onConflict: 'group_id,user_id' })
        .select()
        .single();

      if (error) {
        logger.error({ error }, 'Failed to join group');
        return reply.status(500).send({ data: null, error: 'Failed to join group' });
      }

      return reply.send({ data, error: null });
    }
  );
}
