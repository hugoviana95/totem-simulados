-- Perfis dos usuários (1 por conta do Supabase Auth) e papel de administrador.

create table public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  nome text,
  whatsapp text,
  aceita_avisos boolean not null default true,
  edital_alvo text, -- id do edital escolhido na página inicial (ex.: pcpe-2026-agente)
  papel text not null default 'aluno' check (papel in ('aluno', 'admin')),
  criado_em timestamptz not null default now()
);

alter table public.perfis enable row level security;

-- true se quem fez a requisição é administrador.
-- security definer: lê perfis sem passar pela RLS (evita recursão nas políticas).
create or replace function public.eh_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.perfis
    where id = (select auth.uid()) and papel = 'admin'
  );
$$;

revoke execute on function public.eh_admin() from public, anon;
grant execute on function public.eh_admin() to authenticated;

-- Cada aluno vê o próprio perfil; admin vê todos.
create policy "ver o próprio perfil ou admin vê todos"
  on public.perfis for select
  to authenticated
  using (id = (select auth.uid()) or (select public.eh_admin()));

-- Aluno altera só os próprios dados, e nunca o papel (ver grants abaixo).
create policy "alterar o próprio perfil"
  on public.perfis for update
  to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

revoke all on public.perfis from anon, authenticated;
grant select on public.perfis to authenticated;
grant update (nome, whatsapp, aceita_avisos, edital_alvo) on public.perfis to authenticated;

-- Cria o perfil automaticamente quando alguém se cadastra.
create or replace function public.criar_perfil_novo_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfis (id, email, nome, whatsapp, aceita_avisos, edital_alvo)
  values (
    new.id,
    new.email,
    nullif(new.raw_user_meta_data ->> 'nome', ''),
    nullif(new.raw_user_meta_data ->> 'whatsapp', ''),
    coalesce((new.raw_user_meta_data ->> 'avisos')::boolean, true),
    nullif(new.raw_user_meta_data ->> 'edital', '')
  );
  return new;
end;
$$;

revoke execute on function public.criar_perfil_novo_usuario() from public, anon, authenticated;

create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil_novo_usuario();
