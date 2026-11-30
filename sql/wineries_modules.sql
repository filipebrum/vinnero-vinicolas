-- ============================================================================
-- Vinnero Vinícolas — Migration Inicial (Isolada do módulo de restaurantes)
-- Projeto Supabase: jooagqrgwgtxrmldvwcf
-- ============================================================================
-- Regra de isolamento:
--   * NÃO altera nenhuma tabela, política ou dado existente dos restaurantes
--     (vinnero_state, analytics_events).
--   * Todas as novas estruturas usam prefixo `wineries` / `winery_`.
-- ============================================================================

-- 0. Super Admins da Vinnero (modo "chave na mão")
CREATE TABLE IF NOT EXISTS public.winery_admins (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  email text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT winery_admins_identifier_required CHECK (user_id IS NOT NULL OR email IS NOT NULL)
);

ALTER TABLE public.winery_admins ENABLE ROW LEVEL SECURITY;

-- Função helper para verificar se o usuário autenticado é Super Admin Vinnero.
-- Aceita tanto `app_metadata.role = 'super_admin'` no Supabase Auth quanto
-- cadastro explícito em `public.winery_admins` (por user_id ou e-mail).
CREATE OR REPLACE FUNCTION public.is_vinnero_super_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    COALESCE((auth.jwt() -> 'app_metadata' ->> 'role') = 'super_admin', false)
    OR EXISTS (
      SELECT 1
      FROM public.winery_admins a
      WHERE (a.user_id IS NOT NULL AND a.user_id = auth.uid())
         OR (
           a.email IS NOT NULL
           AND lower(a.email) = lower(COALESCE(auth.jwt() ->> 'email', ''))
         )
    );
$$;

GRANT EXECUTE ON FUNCTION public.is_vinnero_super_admin() TO authenticated, anon;

-- 1. Tabela principal de Vinícolas
CREATE TABLE IF NOT EXISTS public.wineries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  state text NOT NULL,
  region text NOT NULL,
  city text NOT NULL,
  bio text,
  logo_url text,
  cover_url text,
  plan text NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'vitrine', 'ecossistema')),
  is_founder boolean NOT NULL DEFAULT false,
  whatsapp_sales text,
  accepts_visits boolean NOT NULL DEFAULT false,
  whatsapp_tourism text,
  tourism_hours text,
  maps_url text,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Catálogo de Rótulos da Vinícola
CREATE TABLE IF NOT EXISTS public.winery_wines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  winery_id uuid NOT NULL REFERENCES public.wineries(id) ON DELETE CASCADE,
  name text NOT NULL,
  type text NOT NULL CHECK (type IN ('Tinto', 'Branco', 'Rosé', 'Espumante', 'Sobremesa')),
  grape text NOT NULL,
  vintage text,
  price numeric(10,2),
  tasting_notes text,
  image_url text,
  in_stock boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Representantes Comerciais (B2B)
CREATE TABLE IF NOT EXISTS public.winery_representatives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  winery_id uuid NOT NULL REFERENCES public.wineries(id) ON DELETE CASCADE,
  name text NOT NULL,
  region_covered text NOT NULL,
  whatsapp text NOT NULL,
  email text,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Ponte opcional "Onde Encontrar" (Restaurantes parceiros)
-- Nota: os restaurantes atuais residem em JSON na tabela vinnero_state;
-- mantemos restaurant_id uuid sem FK para não acoplar nem alterar produção.
CREATE TABLE IF NOT EXISTS public.winery_restaurant_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  winery_id uuid NOT NULL REFERENCES public.wineries(id) ON DELETE CASCADE,
  restaurant_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (winery_id, restaurant_id)
);

-- ============================================================================
-- Índices para performance
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_wineries_slug ON public.wineries(slug);
CREATE INDEX IF NOT EXISTS idx_wineries_region ON public.wineries(region);
CREATE INDEX IF NOT EXISTS idx_wineries_state ON public.wineries(state);
CREATE INDEX IF NOT EXISTS idx_wineries_is_active ON public.wineries(is_active);
CREATE INDEX IF NOT EXISTS idx_winery_wines_winery_id ON public.winery_wines(winery_id);
CREATE INDEX IF NOT EXISTS idx_winery_reps_winery_id ON public.winery_representatives(winery_id);
CREATE INDEX IF NOT EXISTS idx_winery_links_winery_id ON public.winery_restaurant_links(winery_id);

-- ============================================================================
-- Regras de integridade no banco (proteção de plano e campos restritos)
-- ============================================================================

-- Impede que o dono da vinícola altere seu próprio plano, selo fundador ou owner_id.
-- Super Admin e execuções administrativas (SQL Editor / service_role) seguem livres.
CREATE OR REPLACE FUNCTION public.guard_winery_restricted_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_vinnero_super_admin() THEN
    IF NEW.plan IS DISTINCT FROM OLD.plan
       OR NEW.is_founder IS DISTINCT FROM OLD.is_founder
       OR NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN
      RAISE EXCEPTION 'Apenas administradores Vinnero podem alterar plano, selo fundador ou proprietário.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_winery_restricted_fields ON public.wineries;
CREATE TRIGGER trg_guard_winery_restricted_fields
  BEFORE UPDATE ON public.wineries
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_winery_restricted_fields();

-- Bloqueia no servidor o cadastro de mais de 3 rótulos para donos no plano 'free'.
-- Super Admin e seeds (SQL Editor) podem inserir livremente.
CREATE OR REPLACE FUNCTION public.enforce_free_plan_wine_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_plan text;
  v_count integer;
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_vinnero_super_admin() THEN
    SELECT w.plan INTO v_plan
    FROM public.wineries w
    WHERE w.id = NEW.winery_id;

    IF v_plan = 'free' THEN
      SELECT count(*) INTO v_count
      FROM public.winery_wines
      WHERE winery_id = NEW.winery_id;

      IF v_count >= 3 THEN
        RAISE EXCEPTION 'Plano Presença (free) permite no máximo 3 rótulos. Faça upgrade para o Plano Vitrine ou Ecossistema.';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_free_plan_wine_limit ON public.winery_wines;
CREATE TRIGGER trg_enforce_free_plan_wine_limit
  BEFORE INSERT ON public.winery_wines
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_free_plan_wine_limit();

-- ============================================================================
-- Row Level Security (RLS)
-- ============================================================================
ALTER TABLE public.wineries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.winery_wines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.winery_representatives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.winery_restaurant_links ENABLE ROW LEVEL SECURITY;

-- Políticas de Leitura Pública
DROP POLICY IF EXISTS "Public read active wineries" ON public.wineries;
CREATE POLICY "Public read active wineries" ON public.wineries
  FOR SELECT USING (is_active = true);

DROP POLICY IF EXISTS "Public read winery wines" ON public.winery_wines;
CREATE POLICY "Public read winery wines" ON public.winery_wines
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.wineries w WHERE w.id = winery_id AND w.is_active = true)
  );

DROP POLICY IF EXISTS "Public read winery reps" ON public.winery_representatives;
CREATE POLICY "Public read winery reps" ON public.winery_representatives
  FOR SELECT USING (
    EXISTS (SELECT 1 FROM public.wineries w WHERE w.id = winery_id AND w.is_active = true)
  );

DROP POLICY IF EXISTS "Public read winery links" ON public.winery_restaurant_links;
CREATE POLICY "Public read winery links" ON public.winery_restaurant_links
  FOR SELECT USING (true);

-- Políticas de Escrita (Dono da Vinícola)
DROP POLICY IF EXISTS "Owner manage own winery" ON public.wineries;
CREATE POLICY "Owner manage own winery" ON public.wineries
  FOR ALL USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

DROP POLICY IF EXISTS "Owner manage own wines" ON public.winery_wines;
CREATE POLICY "Owner manage own wines" ON public.winery_wines
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.wineries w WHERE w.id = winery_id AND w.owner_id = auth.uid())
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM public.wineries w WHERE w.id = winery_id AND w.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "Owner manage own reps" ON public.winery_representatives;
CREATE POLICY "Owner manage own reps" ON public.winery_representatives
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.wineries w WHERE w.id = winery_id AND w.owner_id = auth.uid())
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM public.wineries w WHERE w.id = winery_id AND w.owner_id = auth.uid())
  );

DROP POLICY IF EXISTS "Owner manage own links" ON public.winery_restaurant_links;
CREATE POLICY "Owner manage own links" ON public.winery_restaurant_links
  FOR ALL USING (
    EXISTS (SELECT 1 FROM public.wineries w WHERE w.id = winery_id AND w.owner_id = auth.uid())
  ) WITH CHECK (
    EXISTS (SELECT 1 FROM public.wineries w WHERE w.id = winery_id AND w.owner_id = auth.uid())
  );

-- Políticas de Super Admin Vinnero ("chave na mão")
DROP POLICY IF EXISTS "Super admin manage winery_admins" ON public.winery_admins;
CREATE POLICY "Super admin manage winery_admins" ON public.winery_admins
  FOR ALL USING (public.is_vinnero_super_admin())
  WITH CHECK (public.is_vinnero_super_admin());

DROP POLICY IF EXISTS "Super admin manage all wineries" ON public.wineries;
CREATE POLICY "Super admin manage all wineries" ON public.wineries
  FOR ALL USING (public.is_vinnero_super_admin())
  WITH CHECK (public.is_vinnero_super_admin());

DROP POLICY IF EXISTS "Super admin manage all winery wines" ON public.winery_wines;
CREATE POLICY "Super admin manage all winery wines" ON public.winery_wines
  FOR ALL USING (public.is_vinnero_super_admin())
  WITH CHECK (public.is_vinnero_super_admin());

DROP POLICY IF EXISTS "Super admin manage all winery reps" ON public.winery_representatives;
CREATE POLICY "Super admin manage all winery reps" ON public.winery_representatives
  FOR ALL USING (public.is_vinnero_super_admin())
  WITH CHECK (public.is_vinnero_super_admin());

DROP POLICY IF EXISTS "Super admin manage all winery links" ON public.winery_restaurant_links;
CREATE POLICY "Super admin manage all winery links" ON public.winery_restaurant_links
  FOR ALL USING (public.is_vinnero_super_admin())
  WITH CHECK (public.is_vinnero_super_admin());

-- ============================================================================
-- Supabase Storage — Bucket dedicado `winery-media`
-- Convenção de caminho: {winery_id}/logo.jpg | {winery_id}/cover.jpg | {winery_id}/wines/{arquivo}
-- ============================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'winery-media',
  'winery-media',
  true,
  5242880, -- 5 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/svg+xml']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public read winery-media" ON storage.objects;
CREATE POLICY "Public read winery-media" ON storage.objects
  FOR SELECT USING (bucket_id = 'winery-media');

DROP POLICY IF EXISTS "Owner upload winery-media" ON storage.objects;
CREATE POLICY "Owner upload winery-media" ON storage.objects
  FOR INSERT WITH CHECK (
    bucket_id = 'winery-media'
    AND (
      public.is_vinnero_super_admin()
      OR EXISTS (
        SELECT 1
        FROM public.wineries w
        WHERE w.id::text = (storage.foldername(name))[1]
          AND w.owner_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "Owner update winery-media" ON storage.objects;
CREATE POLICY "Owner update winery-media" ON storage.objects
  FOR UPDATE USING (
    bucket_id = 'winery-media'
    AND (
      public.is_vinnero_super_admin()
      OR EXISTS (
        SELECT 1
        FROM public.wineries w
        WHERE w.id::text = (storage.foldername(name))[1]
          AND w.owner_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "Owner delete winery-media" ON storage.objects;
CREATE POLICY "Owner delete winery-media" ON storage.objects
  FOR DELETE USING (
    bucket_id = 'winery-media'
    AND (
      public.is_vinnero_super_admin()
      OR EXISTS (
        SELECT 1
        FROM public.wineries w
        WHERE w.id::text = (storage.foldername(name))[1]
          AND w.owner_id = auth.uid()
      )
    )
  );

-- ============================================================================
-- Pós-instalação (execute separadamente substituindo pelo seu e-mail do Auth):
--   INSERT INTO public.winery_admins (email) VALUES ('seu-email@vinnero.com.br')
--   ON CONFLICT (email) DO NOTHING;
-- ============================================================================
