-- ============================================================================
-- My_Portfolio CMS Schema, RLS Policies & Storage Bucket
-- Run this migration in your Supabase SQL Editor.
-- ============================================================================

-- 1. Admin allowlist table
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Helper function to check whether the authenticated caller is an admin
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()
  );
$$;

-- 3. Portfolio tables
CREATE TABLE IF NOT EXISTS public.achievements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  place text NOT NULL,
  category text NOT NULL,
  event text NOT NULL,
  scope text NOT NULL,
  accent text NOT NULL DEFAULT '#3b82f6',
  icon text NOT NULL DEFAULT 'star' CHECK (icon IN ('trophy', 'medal', 'star')),
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  subtitle text NOT NULL,
  description text NOT NULL,
  tags text[] NOT NULL DEFAULT '{}',
  role text NOT NULL,
  github text,
  live text,
  in_development boolean NOT NULL DEFAULT false,
  featured boolean NOT NULL DEFAULT false,
  accent text NOT NULL UNIQUE,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.certificates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  issuer text NOT NULL,
  date text NOT NULL,
  description text NOT NULL,
  image text,
  credential_id text,
  link text,
  accent text DEFAULT '#3b82f6',
  featured boolean NOT NULL DEFAULT false,
  preview_tags jsonb,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.skills (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL CHECK (category IN ('languages', 'frameworks', 'databases', 'tools')),
  icon_url text,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Enable Row Level Security (RLS) on all tables
ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.certificates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;

-- 5. RLS Policies
-- admin_users: authenticated user can read only their own row
DROP POLICY IF EXISTS "admin_users_select_own" ON public.admin_users;
CREATE POLICY "admin_users_select_own"
  ON public.admin_users
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- achievements: public read, admin-only write
DROP POLICY IF EXISTS "achievements_public_read" ON public.achievements;
CREATE POLICY "achievements_public_read"
  ON public.achievements
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "achievements_admin_insert" ON public.achievements;
CREATE POLICY "achievements_admin_insert"
  ON public.achievements
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "achievements_admin_update" ON public.achievements;
CREATE POLICY "achievements_admin_update"
  ON public.achievements
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "achievements_admin_delete" ON public.achievements;
CREATE POLICY "achievements_admin_delete"
  ON public.achievements
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- projects: public read, admin-only write
DROP POLICY IF EXISTS "projects_public_read" ON public.projects;
CREATE POLICY "projects_public_read"
  ON public.projects
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "projects_admin_insert" ON public.projects;
CREATE POLICY "projects_admin_insert"
  ON public.projects
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "projects_admin_update" ON public.projects;
CREATE POLICY "projects_admin_update"
  ON public.projects
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "projects_admin_delete" ON public.projects;
CREATE POLICY "projects_admin_delete"
  ON public.projects
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- certificates: public read, admin-only write
DROP POLICY IF EXISTS "certificates_public_read" ON public.certificates;
CREATE POLICY "certificates_public_read"
  ON public.certificates
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "certificates_admin_insert" ON public.certificates;
CREATE POLICY "certificates_admin_insert"
  ON public.certificates
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "certificates_admin_update" ON public.certificates;
CREATE POLICY "certificates_admin_update"
  ON public.certificates
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "certificates_admin_delete" ON public.certificates;
CREATE POLICY "certificates_admin_delete"
  ON public.certificates
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- skills: public read, admin-only write
DROP POLICY IF EXISTS "skills_public_read" ON public.skills;
CREATE POLICY "skills_public_read"
  ON public.skills
  FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "skills_admin_insert" ON public.skills;
CREATE POLICY "skills_admin_insert"
  ON public.skills
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "skills_admin_update" ON public.skills;
CREATE POLICY "skills_admin_update"
  ON public.skills
  FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "skills_admin_delete" ON public.skills;
CREATE POLICY "skills_admin_delete"
  ON public.skills
  FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- 6. Storage Bucket: portfolio-assets (public read, admin-only upload/update/delete)
INSERT INTO storage.buckets (id, name, public)
VALUES ('portfolio-assets', 'portfolio-assets', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "portfolio_assets_public_read" ON storage.objects;
CREATE POLICY "portfolio_assets_public_read"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'portfolio-assets');

DROP POLICY IF EXISTS "portfolio_assets_admin_insert" ON storage.objects;
CREATE POLICY "portfolio_assets_admin_insert"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'portfolio-assets' AND public.is_admin());

DROP POLICY IF EXISTS "portfolio_assets_admin_update" ON storage.objects;
CREATE POLICY "portfolio_assets_admin_update"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (bucket_id = 'portfolio-assets' AND public.is_admin())
  WITH CHECK (bucket_id = 'portfolio-assets' AND public.is_admin());

DROP POLICY IF EXISTS "portfolio_assets_admin_delete" ON storage.objects;
CREATE POLICY "portfolio_assets_admin_delete"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (bucket_id = 'portfolio-assets' AND public.is_admin());

-- ============================================================================
-- AFTER CREATING YOUR OWNER ACCOUNT IN SUPABASE AUTHENTICATION -> USERS:
-- Copy your user UUID and run:
--   INSERT INTO public.admin_users (user_id) VALUES ('YOUR-USER-UUID-HERE');
-- ============================================================================
