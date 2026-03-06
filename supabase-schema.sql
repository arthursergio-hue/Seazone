-- =====================================================
-- Seazone 360° Hotspot Manager — Supabase Schema
-- Run this in the Supabase SQL Editor
-- =====================================================

-- 1. User profiles (extends auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id         UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email      TEXT NOT NULL,
  role       TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('admin', 'user')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, role)
  VALUES (
    NEW.id,
    NEW.email,
    CASE WHEN NEW.email = 'arthur.sergio@seazone.com.br' THEN 'admin' ELSE 'user' END
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 2. Projects
CREATE TABLE IF NOT EXISTS projects (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  description TEXT,
  cover_url   TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW(),
  user_id     UUID REFERENCES auth.users(id)
);

-- 3. Images (panoramas + floor plans)
CREATE TABLE IF NOT EXISTS images (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id  UUID REFERENCES projects(id) ON DELETE CASCADE,
  name        TEXT NOT NULL,
  storage_key TEXT NOT NULL,
  url         TEXT,
  image_type  TEXT NOT NULL DEFAULT 'panorama' CHECK (image_type IN ('panorama', 'floorplan')),
  order_index INT DEFAULT 0,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Hotspots
CREATE TABLE IF NOT EXISTS hotspots (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  image_id        UUID REFERENCES images(id) ON DELETE CASCADE,
  project_id      UUID REFERENCES projects(id) ON DELETE CASCADE,
  x               FLOAT NOT NULL,
  y               FLOAT NOT NULL,
  title           TEXT NOT NULL,
  status          TEXT DEFAULT 'avail' CHECK (status IN ('avail','reserv','sold','custom')),
  floor           TEXT,
  area            TEXT,
  capacity        TEXT,
  price           TEXT,
  view            TEXT,
  description     TEXT,
  link            TEXT,
  target_image_id UUID REFERENCES images(id) ON DELETE SET NULL,
  size            INT DEFAULT 12,
  order_index     INT DEFAULT 0,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Units (optional — for richer data model)
CREATE TABLE IF NOT EXISTS units (
  id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id        UUID REFERENCES projects(id) ON DELETE CASCADE,
  name              TEXT NOT NULL,
  capacity          TEXT,
  price             TEXT,
  status            TEXT DEFAULT 'avail' CHECK (status IN ('avail','reserv','sold','custom')),
  floor             TEXT,
  area              TEXT,
  view              TEXT,
  description       TEXT,
  panorama_image_id UUID REFERENCES images(id) ON DELETE SET NULL,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- Row Level Security (RLS)
-- =====================================================

ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE images ENABLE ROW LEVEL SECURITY;
ALTER TABLE hotspots ENABLE ROW LEVEL SECURITY;
ALTER TABLE units ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Profiles: users can read all, only update their own
CREATE POLICY "Profiles are viewable by all authenticated users"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Admins can update any profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Projects: all authenticated can read, only admins can write
CREATE POLICY "Projects are viewable by all authenticated users"
  ON projects FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Projects are viewable publicly for /view route"
  ON projects FOR SELECT
  TO anon
  USING (true);

CREATE POLICY "Admins can insert projects"
  ON projects FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Admins can update projects"
  ON projects FOR UPDATE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

CREATE POLICY "Admins can delete projects"
  ON projects FOR DELETE
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- Images: same pattern
CREATE POLICY "Images are viewable by all" ON images FOR SELECT TO authenticated USING (true);
CREATE POLICY "Images are viewable publicly" ON images FOR SELECT TO anon USING (true);
CREATE POLICY "Admins can insert images" ON images FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY "Admins can update images" ON images FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY "Admins can delete images" ON images FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- Hotspots: same pattern
CREATE POLICY "Hotspots are viewable by all" ON hotspots FOR SELECT TO authenticated USING (true);
CREATE POLICY "Hotspots are viewable publicly" ON hotspots FOR SELECT TO anon USING (true);
CREATE POLICY "Admins can insert hotspots" ON hotspots FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY "Admins can update hotspots" ON hotspots FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY "Admins can delete hotspots" ON hotspots FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- Units: same pattern
CREATE POLICY "Units are viewable by all" ON units FOR SELECT TO authenticated USING (true);
CREATE POLICY "Units are viewable publicly" ON units FOR SELECT TO anon USING (true);
CREATE POLICY "Admins can insert units" ON units FOR INSERT TO authenticated WITH CHECK (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY "Admins can update units" ON units FOR UPDATE TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));
CREATE POLICY "Admins can delete units" ON units FOR DELETE TO authenticated USING (EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- =====================================================
-- Storage bucket
-- =====================================================
-- Run in Supabase Dashboard > Storage:
-- 1. Create bucket: "project-images" (public)
-- 2. Add policy: Allow authenticated users to upload (INSERT)
-- 3. Add policy: Allow all to read (SELECT)

-- =====================================================
-- Enable Realtime for hotspots
-- =====================================================
ALTER PUBLICATION supabase_realtime ADD TABLE hotspots;
