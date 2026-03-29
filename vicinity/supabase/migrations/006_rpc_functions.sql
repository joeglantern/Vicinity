-- Migration 006: PostGIS RPC Functions
-- Provides upsert_location, get_nearby_users, and count_users_in_radius
-- used by POST /api/scan in the backend.

-- ---------------------------------------------------------------------------
-- upsert_location
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION upsert_location(
  p_user_id UUID,
  p_lat     DOUBLE PRECISION,
  p_lng     DOUBLE PRECISION
) RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  INSERT INTO locations (user_id, coords, updated_at)
  VALUES (
    p_user_id,
    ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326),
    NOW()
  )
  ON CONFLICT (user_id)
  DO UPDATE SET
    coords     = ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326),
    updated_at = NOW();
$$;

-- ---------------------------------------------------------------------------
-- get_nearby_users
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION get_nearby_users(
  p_user_id  UUID,
  p_lat      DOUBLE PRECISION,
  p_lng      DOUBLE PRECISION,
  p_radius_m DOUBLE PRECISION
) RETURNS TABLE (
  id          UUID,
  username    TEXT,
  avatar_url  TEXT,
  is_online   BOOLEAN,
  created_at  TIMESTAMPTZ,
  distance_m  DOUBLE PRECISION,
  bearing_deg DOUBLE PRECISION
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    u.id,
    u.username,
    u.avatar_url,
    u.is_online,
    u.created_at,
    ST_Distance(
      l.coords::geography,
      ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography
    )                                                         AS distance_m,
    degrees(ST_Azimuth(
      ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326),
      l.coords
    ))                                                        AS bearing_deg
  FROM locations l
  JOIN users u ON u.id = l.user_id
  WHERE
    u.id <> p_user_id
    AND ST_DWithin(
      l.coords::geography,
      ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography,
      p_radius_m
    )
    AND l.updated_at > NOW() - INTERVAL '5 minutes'
  ORDER BY distance_m ASC;
$$;

-- ---------------------------------------------------------------------------
-- count_users_in_radius
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION count_users_in_radius(
  p_lat      DOUBLE PRECISION,
  p_lng      DOUBLE PRECISION,
  p_radius_m DOUBLE PRECISION
) RETURNS INTEGER
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COUNT(*)::INTEGER
  FROM locations l
  WHERE
    ST_DWithin(
      l.coords::geography,
      ST_SetSRID(ST_MakePoint(p_lng, p_lat), 4326)::geography,
      p_radius_m
    )
    AND l.updated_at > NOW() - INTERVAL '5 minutes';
$$;

-- ---------------------------------------------------------------------------
-- Grants
-- ---------------------------------------------------------------------------
GRANT EXECUTE ON FUNCTION upsert_location       TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION get_nearby_users      TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION count_users_in_radius TO authenticated, service_role;
