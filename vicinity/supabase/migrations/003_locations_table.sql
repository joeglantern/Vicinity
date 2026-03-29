CREATE TABLE IF NOT EXISTS locations (
  user_id UUID REFERENCES users(id) ON DELETE CASCADE PRIMARY KEY,
  coords GEOMETRY(POINT, 4326) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX locations_coords_gist ON locations USING GIST(coords);

ALTER TABLE locations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "locations_read_all"
  ON locations FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "locations_upsert_own"
  ON locations FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "locations_update_own"
  ON locations FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
