-- =====================================================
-- SeaZone360 — Complete Supabase Schema
-- Run this in the Supabase SQL Editor
-- =====================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =====================================================
-- 1. PROFILES (extends auth.users)
-- =====================================================
CREATE TABLE IF NOT EXISTS profiles (
  id         UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name       TEXT,
  email      TEXT NOT NULL,
  role       TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'editor', 'user')),
  active     BOOLEAN DEFAULT true,
  theme      TEXT DEFAULT 'light',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    CASE
      WHEN NEW.email = 'arthur.sergio@seazone.com.br' THEN 'admin'
      WHEN NEW.email LIKE '%@seazone.com.br' THEN 'editor'
      ELSE 'user'
    END
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- =====================================================
-- 2. PROJECTS
-- =====================================================
CREATE TABLE IF NOT EXISTS projects (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  loc         TEXT,
  description TEXT,
  img         TEXT,
  cover_url   TEXT,
  status      TEXT DEFAULT 'Lançamento',
  wa          TEXT,
  user_id     UUID REFERENCES auth.users(id),
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 3. UNITS
-- =====================================================
CREATE TABLE IF NOT EXISTS units (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id        UUID REFERENCES projects(id) ON DELETE CASCADE,
  name              TEXT NOT NULL,
  status            TEXT DEFAULT 'avail' CHECK (status IN ('avail','reserv','sold','custom')),
  capacity          TEXT,
  price             TEXT,
  area              TEXT,
  floor             TEXT,
  view              TEXT,
  description       TEXT,
  plan              TEXT,
  panorama_image_id UUID,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 4. IMAGES (panoramas + photos)
-- =====================================================
CREATE TABLE IF NOT EXISTS images (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  UUID REFERENCES projects(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  type        TEXT DEFAULT '360ext' CHECK (type IN ('360ext', '360int', 'foto')),
  url         TEXT,
  storage_key TEXT,
  image_type  TEXT DEFAULT 'panorama' CHECK (image_type IN ('panorama', 'floorplan')),
  unit_id     UUID REFERENCES units(id) ON DELETE SET NULL,
  order_index INT DEFAULT 0,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 5. HOTSPOTS (pins on panorama)
-- =====================================================
CREATE TABLE IF NOT EXISTS hotspots (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  image_id        UUID REFERENCES images(id) ON DELETE CASCADE,
  project_id      UUID REFERENCES projects(id) ON DELETE CASCADE,
  pitch           FLOAT DEFAULT 0,
  yaw             FLOAT DEFAULT 0,
  x               FLOAT DEFAULT 0,
  y               FLOAT DEFAULT 0,
  title           TEXT NOT NULL,
  status          TEXT DEFAULT 'avail' CHECK (status IN ('avail','reserv','sold','custom')),
  unit_id         UUID REFERENCES units(id) ON DELETE SET NULL,
  size            INT DEFAULT 26,
  floor           TEXT,
  area            TEXT,
  capacity        TEXT,
  price           TEXT,
  view            TEXT,
  description     TEXT,
  link            TEXT,
  target_image_id UUID REFERENCES images(id) ON DELETE SET NULL,
  order_index     INT DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 6. FLOORPLANS
-- =====================================================
CREATE TABLE IF NOT EXISTS floorplans (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  UUID REFERENCES projects(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  url         TEXT,
  storage_key TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 7. FPHOTSPOTS (pins on floor plan)
-- =====================================================
CREATE TABLE IF NOT EXISTS fphotspots (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id   UUID REFERENCES projects(id) ON DELETE CASCADE,
  floorplan_id UUID REFERENCES floorplans(id) ON DELETE CASCADE,
  x            FLOAT DEFAULT 0,
  y            FLOAT DEFAULT 0,
  title        TEXT NOT NULL,
  status       TEXT DEFAULT 'avail' CHECK (status IN ('avail','reserv','sold','custom')),
  unit_id      UUID REFERENCES units(id) ON DELETE SET NULL,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 8. NAVPINS (navigation on panorama)
-- =====================================================
CREATE TABLE IF NOT EXISTS navpins (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  image_id   UUID REFERENCES images(id) ON DELETE CASCADE,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE,
  label      TEXT,
  target     UUID REFERENCES images(id) ON DELETE SET NULL,
  ico        TEXT DEFAULT 'arrow-right',
  floor_num  TEXT,
  pitch      FLOAT DEFAULT 0,
  yaw        FLOAT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 9. FPNAVPINS (navigation on floor plan)
-- =====================================================
CREATE TABLE IF NOT EXISTS fpnavpins (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id   UUID REFERENCES projects(id) ON DELETE CASCADE,
  floorplan_id UUID REFERENCES floorplans(id) ON DELETE CASCADE,
  x            FLOAT DEFAULT 0,
  y            FLOAT DEFAULT 0,
  label        TEXT,
  target       UUID REFERENCES images(id) ON DELETE SET NULL,
  ico          TEXT DEFAULT 'eye',
  floor_num    TEXT,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 10. PENDING (access requests)
-- =====================================================
CREATE TABLE IF NOT EXISTS pending (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name       TEXT NOT NULL,
  email      TEXT NOT NULL,
  company    TEXT,
  role       TEXT DEFAULT 'user',
  type       TEXT DEFAULT 'register',
  status     TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- 11. CONFIG (single row)
-- =====================================================
CREATE TABLE IF NOT EXISTS config (
  id               INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  cat_title        TEXT DEFAULT 'Portfólio de Projetos',
  cat_sub          TEXT DEFAULT 'Selecione um empreendimento para explorar',
  theme            TEXT DEFAULT 'light',
  allowed_domain   TEXT DEFAULT 'seazone.com.br',
  google_client_id TEXT
);
INSERT INTO config (id) VALUES (1) ON CONFLICT DO NOTHING;

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE units ENABLE ROW LEVEL SECURITY;
ALTER TABLE images ENABLE ROW LEVEL SECURITY;
ALTER TABLE hotspots ENABLE ROW LEVEL SECURITY;
ALTER TABLE floorplans ENABLE ROW LEVEL SECURITY;
ALTER TABLE fphotspots ENABLE ROW LEVEL SECURITY;
ALTER TABLE navpins ENABLE ROW LEVEL SECURITY;
ALTER TABLE fpnavpins ENABLE ROW LEVEL SECURITY;
ALTER TABLE pending ENABLE ROW LEVEL SECURITY;
ALTER TABLE config ENABLE ROW LEVEL SECURITY;

-- Profiles
CREATE POLICY "profiles_select" ON profiles FOR SELECT USING (true);
CREATE POLICY "profiles_update_self" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "profiles_admin" ON profiles FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Projects
CREATE POLICY "projects_select" ON projects FOR SELECT USING (true);
CREATE POLICY "projects_write" ON projects FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin','editor'))
);

-- Units
CREATE POLICY "units_select" ON units FOR SELECT USING (true);
CREATE POLICY "units_write" ON units FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin','editor'))
);

-- Images
CREATE POLICY "images_select" ON images FOR SELECT USING (true);
CREATE POLICY "images_write" ON images FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin','editor'))
);

-- Hotspots
CREATE POLICY "hotspots_select" ON hotspots FOR SELECT USING (true);
CREATE POLICY "hotspots_write" ON hotspots FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin','editor'))
);

-- Floorplans
CREATE POLICY "floorplans_select" ON floorplans FOR SELECT USING (true);
CREATE POLICY "floorplans_write" ON floorplans FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin','editor'))
);

-- Fphotspots
CREATE POLICY "fphotspots_select" ON fphotspots FOR SELECT USING (true);
CREATE POLICY "fphotspots_write" ON fphotspots FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin','editor'))
);

-- Navpins
CREATE POLICY "navpins_select" ON navpins FOR SELECT USING (true);
CREATE POLICY "navpins_write" ON navpins FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin','editor'))
);

-- Fpnavpins
CREATE POLICY "fpnavpins_select" ON fpnavpins FOR SELECT USING (true);
CREATE POLICY "fpnavpins_write" ON fpnavpins FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role IN ('admin','editor'))
);

-- Pending
CREATE POLICY "pending_insert" ON pending FOR INSERT WITH CHECK (true);
CREATE POLICY "pending_admin" ON pending FOR SELECT USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);
CREATE POLICY "pending_admin_write" ON pending FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- Config
CREATE POLICY "config_select" ON config FOR SELECT USING (true);
CREATE POLICY "config_admin" ON config FOR ALL USING (
  EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
);

-- =====================================================
-- REALTIME
-- =====================================================
ALTER PUBLICATION supabase_realtime ADD TABLE projects;
ALTER PUBLICATION supabase_realtime ADD TABLE units;
ALTER PUBLICATION supabase_realtime ADD TABLE hotspots;
ALTER PUBLICATION supabase_realtime ADD TABLE images;
ALTER PUBLICATION supabase_realtime ADD TABLE floorplans;
ALTER PUBLICATION supabase_realtime ADD TABLE fphotspots;
ALTER PUBLICATION supabase_realtime ADD TABLE navpins;
ALTER PUBLICATION supabase_realtime ADD TABLE pending;
