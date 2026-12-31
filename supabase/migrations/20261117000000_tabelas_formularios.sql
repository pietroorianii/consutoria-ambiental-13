-- Axis — tabelas dos formulários (CONTATOS e ORÇAMENTOS).
-- O projeto do site passou a ter banco próprio (Lovable Cloud); esta migration recria as tabelas
-- com a mesma estrutura que o código já usa (src/integrations/supabase/types.ts).
-- As regras de segurança (RLS: o site só insere) estão em 20261118000000_rls_formularios.sql.

create table if not exists public."CONTATOS" (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  company text,
  phone text
);

create table if not exists public."ORÇAMENTOS" (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  full_name text not null,
  phone text not null,
  email text not null,
  company text,
  service text not null,
  service_details text not null,
  location text not null,
  deadline text not null,
  description text not null,
  has_license text not null,
  has_notifications text not null,
  segment text not null,
  size text not null,
  document_id text not null,
  terms_accepted boolean not null,
  estimated_budget text,
  file_attachments jsonb,
  license_details text,
  notification_details text,
  observations text
);
