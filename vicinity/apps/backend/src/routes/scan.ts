import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { supabase } from '../lib/supabase.js';
import { logger } from '../lib/logger.js';
import type { User, Group } from '../types/index.js';

const GROUP_RADIUS_M = 50;
const GROUP_MIN_USERS = 3;

const ScanSchema = z.object({
  userId: z.string().uuid(),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
  radiusMeters: z.number().positive().default(500),
});

export async function scanRoutes(fastify: FastifyInstance) {
  fastify.post('/api/scan', async (request, reply) => {
    const parsed = ScanSchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ data: null, error: parsed.error.flatten() });
    }

    const { userId, lat, lng, radiusMeters } = parsed.data;

    // Upsert current user's location via RPC
    const { error: upsertError } = await supabase.rpc('upsert_location', {
      p_user_id: userId,
      p_lat: lat,
      p_lng: lng,
    });

    if (upsertError) {
      logger.error({ upsertError }, 'Failed to upsert location');
      return reply.status(500).send({ data: null, error: 'Failed to update location' });
    }

    // Query nearby users using PostGIS RPC
    const { data: nearbyRaw, error: nearbyError } = await supabase.rpc('get_nearby_users', {
      p_user_id: userId,
      p_lat: lat,
      p_lng: lng,
      p_radius_m: radiusMeters,
    });

    if (nearbyError) {
      logger.error({ nearbyError }, 'Failed to query nearby users');
      return reply.status(500).send({ data: null, error: 'Failed to query nearby users' });
    }

    const nearby: User[] = nearbyRaw ?? [];

    // Group suggestion: count users within GROUP_RADIUS_M
    const { data: groupCountRaw, error: groupCountError } = await supabase.rpc(
      'count_users_in_radius',
      {
        p_lat: lat,
        p_lng: lng,
        p_radius_m: GROUP_RADIUS_M,
      }
    );

    let groupSuggestion: Group | null = null;

    if (!groupCountError && groupCountRaw >= GROUP_MIN_USERS) {
      // Check if an active group already exists near this location
      const { data: existingGroup } = await supabase
        .from('groups')
        .select('*')
        .eq('is_active', true)
        .limit(1)
        .maybeSingle();

      if (existingGroup) {
        groupSuggestion = existingGroup;
      } else {
        // Create a real persisted group
        const { data: newGroup, error: createError } = await supabase
          .from('groups')
          .insert({
            name: `Nearby Group (${groupCountRaw} people)`,
            center: `SRID=4326;POINT(${lng} ${lat})`,
            radius_m: GROUP_RADIUS_M,
            is_active: true,
          })
          .select()
          .single();

        if (createError) {
          logger.warn({ createError }, 'Failed to create group suggestion');
        } else {
          groupSuggestion = newGroup;
        }
      }
    }

    return reply.send({ data: { nearby, groupSuggestion }, error: null });
  });
}
