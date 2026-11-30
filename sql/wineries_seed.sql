-- ============================================================================
-- Vinnero Vinícolas — Seed de Teste (2 vinícolas fictícias)
-- Execute no Supabase SQL Editor APÓS rodar 20261130_wineries_module.sql
-- Idempotente: pode ser reexecutado sem duplicar registros.
-- ============================================================================

-- 1) Vinícola no plano VITRINE + Vinícola Fundadora (is_founder = true)
INSERT INTO public.wineries (
  id,
  slug,
  name,
  state,
  region,
  city,
  bio,
  logo_url,
  cover_url,
  plan,
  is_founder,
  whatsapp_sales,
  accepts_visits,
  whatsapp_tourism,
  tourism_hours,
  maps_url,
  is_active
)
VALUES (
  '11111111-1111-4111-8111-111111111101',
  'casa-altavista',
  'Vinícola Casa Altavista',
  'RS',
  'Vale dos Vinhedos',
  'Bento Gonçalves',
  'Fundada por três gerações de viticultores nas encostas basálticas do Vale dos Vinhedos, a Casa Altavista produz micro-lotes de colheita manual com mínima intervenção, expressando frescor e elegância da Serra Gaúcha.',
  'https://images.unsplash.com/photo-1516594915697-87eb3b1c14ea?w=400&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1506377247377-2a5b3b417ebb?w=1400&auto=format&fit=crop&q=85',
  'vitrine',
  true,
  '5554999990001',
  true,
  '5554999990002',
  'Terça a Domingo, das 10h às 17h30 (degustação guiada mediante agendamento)',
  'https://maps.google.com/?q=Vale+dos+Vinhedos,+Bento+Goncalves,+RS',
  true
)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  state = EXCLUDED.state,
  region = EXCLUDED.region,
  city = EXCLUDED.city,
  bio = EXCLUDED.bio,
  logo_url = EXCLUDED.logo_url,
  cover_url = EXCLUDED.cover_url,
  plan = EXCLUDED.plan,
  is_founder = EXCLUDED.is_founder,
  whatsapp_sales = EXCLUDED.whatsapp_sales,
  accepts_visits = EXCLUDED.accepts_visits,
  whatsapp_tourism = EXCLUDED.whatsapp_tourism,
  tourism_hours = EXCLUDED.tourism_hours,
  maps_url = EXCLUDED.maps_url,
  is_active = EXCLUDED.is_active;

-- 2) Vinícola no plano FREE (Plano Presença)
-- Nota: cadastramos propositalmente 4 rótulos e 1 representante para validar
-- no front-end que o plano 'free' limita a exibição a 3 rótulos, oculta preços,
-- oculta o botão de compra, oculta a aba B2B e exibe só cidade/endereço em Enoturismo.
INSERT INTO public.wineries (
  id,
  slug,
  name,
  state,
  region,
  city,
  bio,
  logo_url,
  cover_url,
  plan,
  is_founder,
  whatsapp_sales,
  accepts_visits,
  whatsapp_tourism,
  tourism_hours,
  maps_url,
  is_active
)
VALUES (
  '11111111-1111-4111-8111-111111111102',
  'quinta-serra-mineira',
  'Quinta da Serra Mineira',
  'MG',
  'Serra da Mantiqueira',
  'Caldas',
  'Vinhedos de altitude cultivados em dupla poda no sul de Minas Gerais, dedicados a vinhos de inverno de produção familiar e pequena escala.',
  'https://images.unsplash.com/photo-1553361371-9b22f78e8b1d?w=400&auto=format&fit=crop&q=80',
  'https://images.unsplash.com/photo-1560493676-04071c5f467b?w=1400&auto=format&fit=crop&q=85',
  'free',
  false,
  '5535999990003',
  true,
  '5535999990003',
  'Sábados e Domingos, das 10h às 16h',
  'https://maps.google.com/?q=Caldas,+MG',
  true
)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  state = EXCLUDED.state,
  region = EXCLUDED.region,
  city = EXCLUDED.city,
  bio = EXCLUDED.bio,
  logo_url = EXCLUDED.logo_url,
  cover_url = EXCLUDED.cover_url,
  plan = EXCLUDED.plan,
  is_founder = EXCLUDED.is_founder,
  whatsapp_sales = EXCLUDED.whatsapp_sales,
  accepts_visits = EXCLUDED.accepts_visits,
  whatsapp_tourism = EXCLUDED.whatsapp_tourism,
  tourism_hours = EXCLUDED.tourism_hours,
  maps_url = EXCLUDED.maps_url,
  is_active = EXCLUDED.is_active;

-- ============================================================================
-- Rótulos — Vinícola Casa Altavista (Vitrine + Fundadora)
-- Inclui todos os 5 tipos e 1 rótulo ESGOTADO (in_stock = false) para testes
-- ============================================================================
INSERT INTO public.winery_wines (id, winery_id, name, type, grape, vintage, price, tasting_notes, image_url, in_stock)
VALUES
  (
    '22222222-2222-4222-8222-222222222101',
    (SELECT id FROM public.wineries WHERE slug = 'casa-altavista'),
    'Altavista Gran Reserva Merlot',
    'Tinto',
    'Merlot',
    '2020',
    168.00,
    'Aromas de amora madura, cacau amargo, cedro e especiarias doces. Taninos finos e final persistente com 14 meses em carvalho francês.',
    'https://images.unsplash.com/photo-1586370434639-0fe43b2d32e6?w=800&auto=format&fit=crop&q=80',
    true
  ),
  (
    '22222222-2222-4222-8222-222222222102',
    (SELECT id FROM public.wineries WHERE slug = 'casa-altavista'),
    'Parcela Basalto Cabernet Franc',
    'Tinto',
    'Cabernet Franc',
    '2021',
    195.00,
    'Notas de framboesa fresca, grafite, ervas finas e leve pimenta-preta. Corpo médio-alto, vibrante e gastronômico.',
    'https://images.unsplash.com/photo-1558001373-7b93ee48ffa0?w=800&auto=format&fit=crop&q=80',
    true
  ),
  (
    '22222222-2222-4222-8222-222222222103',
    (SELECT id FROM public.wineries WHERE slug = 'casa-altavista'),
    'Encosta Alta Chardonnay Sur Lie',
    'Branco',
    'Chardonnay',
    '2023',
    132.00,
    'Pera fresca, raspas de limão-siciliano, flor branca e discreto toque amanteigado de batonnage. Acidez mineral e textura cremosa.',
    'https://images.unsplash.com/photo-1566754436893-98224ee05be4?w=800&auto=format&fit=crop&q=80',
    true
  ),
  (
    '22222222-2222-4222-8222-222222222104',
    (SELECT id FROM public.wineries WHERE slug = 'casa-altavista'),
    'Brisa da Manhã Pinot Noir Rosé',
    'Rosé',
    'Pinot Noir',
    '2024',
    114.00,
    'Cor salmão pálido, morango silvestre, romã e flores de laranjeira. Seco, leve e refrescante.',
    'https://images.unsplash.com/photo-1558346490-a72e53ae2d4f?w=800&auto=format&fit=crop&q=80',
    true
  ),
  (
    '22222222-2222-4222-8222-222222222105',
    (SELECT id FROM public.wineries WHERE slug = 'casa-altavista'),
    'Altavista Nature Método Tradicional 36M',
    'Espumante',
    'Chardonnay, Pinot Noir',
    '2020',
    178.00,
    'Perlage finíssima, brioche tostado, maçã verde e amêndoas frescas. 36 meses de autólise sobre leveduras.',
    'https://images.unsplash.com/photo-1592483648228-b35146a4330c?w=800&auto=format&fit=crop&q=80',
    true
  ),
  (
    '22222222-2222-4222-8222-222222222106',
    (SELECT id FROM public.wineries WHERE slug = 'casa-altavista'),
    'Colheita Tardia Moscato Giallo',
    'Sobremesa',
    'Moscato Giallo',
    '2022',
    145.00,
    'Damasco seco, mel de flor de laranjeira e casca de tangerina cristalizada com acidez equilibrada. Micro-lote de 600 garrafas.',
    'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=800&auto=format&fit=crop&q=80',
    false
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  type = EXCLUDED.type,
  grape = EXCLUDED.grape,
  vintage = EXCLUDED.vintage,
  price = EXCLUDED.price,
  tasting_notes = EXCLUDED.tasting_notes,
  image_url = EXCLUDED.image_url,
  in_stock = EXCLUDED.in_stock;

-- ============================================================================
-- Rótulos — Quinta da Serra Mineira (Plano Free)
-- 4 rótulos no banco para validar o corte obrigatório de 3 rótulos na vitrine
-- ============================================================================
INSERT INTO public.winery_wines (id, winery_id, name, type, grape, vintage, price, tasting_notes, image_url, in_stock)
VALUES
  (
    '22222222-2222-4222-8222-222222222201',
    (SELECT id FROM public.wineries WHERE slug = 'quinta-serra-mineira'),
    'Inverno Mineiro Syrah',
    'Tinto',
    'Syrah',
    '2022',
    158.00,
    'Frutas negras maduras, pimenta-do-reino moída na hora, violeta e sutil nota defumada.',
    'https://images.unsplash.com/photo-1586370434639-0fe43b2d32e6?w=800&auto=format&fit=crop&q=80',
    true
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    (SELECT id FROM public.wineries WHERE slug = 'quinta-serra-mineira'),
    'Pedra Branca Sauvignon Blanc',
    'Branco',
    'Sauvignon Blanc',
    '2024',
    118.00,
    'Maracujá fresco, capim-limão e notas cítricas vibrantes com final limpo.',
    'https://images.unsplash.com/photo-1566754436893-98224ee05be4?w=800&auto=format&fit=crop&q=80',
    true
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    (SELECT id FROM public.wineries WHERE slug = 'quinta-serra-mineira'),
    'Aurora da Mantiqueira Rosé',
    'Rosé',
    'Syrah',
    '2024',
    109.00,
    'Cereja fresca, hibisco e refrescância marcante ideal para dias ensolarados.',
    'https://images.unsplash.com/photo-1558346490-a72e53ae2d4f?w=800&auto=format&fit=crop&q=80',
    true
  ),
  (
    '22222222-2222-4222-8222-222222222204',
    (SELECT id FROM public.wineries WHERE slug = 'quinta-serra-mineira'),
    'Reserva do Cafezal Cabernet Sauvignon',
    'Tinto',
    'Cabernet Sauvignon',
    '2021',
    172.00,
    'Cassis, tabaco fino e estrutura firme de colheita de inverno.',
    'https://images.unsplash.com/photo-1558001373-7b93ee48ffa0?w=800&auto=format&fit=crop&q=80',
    true
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  type = EXCLUDED.type,
  grape = EXCLUDED.grape,
  vintage = EXCLUDED.vintage,
  price = EXCLUDED.price,
  tasting_notes = EXCLUDED.tasting_notes,
  image_url = EXCLUDED.image_url,
  in_stock = EXCLUDED.in_stock;

-- ============================================================================
-- Representantes Comerciais (B2B)
-- ============================================================================
INSERT INTO public.winery_representatives (id, winery_id, name, region_covered, whatsapp, email)
VALUES
  (
    '33333333-3333-4333-8333-333333333101',
    (SELECT id FROM public.wineries WHERE slug = 'casa-altavista'),
    'Marina Bellini — Vendas On-Trade',
    'São Paulo (Capital e Interior) e Região Sul',
    '5511999991101',
    'marina@casaaltavista.com.br'
  ),
  (
    '33333333-3333-4333-8333-333333333102',
    (SELECT id FROM public.wineries WHERE slug = 'casa-altavista'),
    'Rafael Duarte — Representação B2B',
    'Minas Gerais, Rio de Janeiro e Brasília',
    '5531999991102',
    'rafael@casaaltavista.com.br'
  ),
  (
    '33333333-3333-4333-8333-333333333201',
    (SELECT id FROM public.wineries WHERE slug = 'quinta-serra-mineira'),
    'Carlos Nogueira (oculto no plano free)',
    'Minas Gerais',
    '5535999992201',
    'comercial@quintadaserramineira.com.br'
  )
ON CONFLICT (id) DO UPDATE SET
  name = EXCLUDED.name,
  region_covered = EXCLUDED.region_covered,
  whatsapp = EXCLUDED.whatsapp,
  email = EXCLUDED.email;
