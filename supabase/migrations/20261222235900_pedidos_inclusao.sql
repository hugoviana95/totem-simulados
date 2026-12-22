-- Pedidos de inclusão de concurso feitos na página inicial (sem login). Só acrescenta: tabela nova e funções novas.
create table public.pedidos_inclusao (
  id bigint generated always as identity primary key,
  orgao text not null check (char_length(orgao) between 2 and 120),
  cargo text check (char_length(cargo) <= 120),
  uf text check (char_length(uf) <= 40),
  -- Hash do IP feito no servidor (nunca o IP), só para limitar envios repetidos.
  origem text not null check (char_length(origem) <= 128),
  resolvido boolean not null default false,
  criado_em timestamptz not null default now()
);
create index on public.pedidos_inclusao (resolvido, criado_em desc);
create index on public.pedidos_inclusao (origem, criado_em desc);
alter table public.pedidos_inclusao enable row level security;
create policy "admin vê os pedidos"
  on public.pedidos_inclusao for select to authenticated
  using ((select privado.eh_admin()));

-- Grava um pedido. Limites: 5 por origem por hora, o mesmo pedido da mesma origem só 1 vez por dia, 300 por dia no total.
create or replace function public.pedir_inclusao(p_orgao text, p_cargo text, p_uf text, p_origem text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_orgao text := nullif(btrim(p_orgao), '');
  v_cargo text := nullif(btrim(p_cargo), '');
  v_uf text := nullif(btrim(p_uf), '');
begin
  if v_orgao is null or char_length(v_orgao) < 2 then raise exception 'Informe o órgão ou concurso.'; end if;
  if p_origem is null or char_length(p_origem) < 16 then raise exception 'origem inválida'; end if;
  if (select count(*) from public.pedidos_inclusao where origem = p_origem and criado_em > now() - interval '1 hour') >= 5
     or (select count(*) from public.pedidos_inclusao where criado_em > now() - interval '1 day') >= 300 then
    raise exception 'Muitos pedidos. Tente de novo mais tarde.';
  end if;
  if exists (select 1 from public.pedidos_inclusao where origem = p_origem and lower(orgao) = lower(v_orgao)
             and coalesce(lower(cargo), '') = coalesce(lower(v_cargo), '') and criado_em > now() - interval '1 day') then
    return; -- repetido: não grava de novo
  end if;
  insert into public.pedidos_inclusao (orgao, cargo, uf, origem)
  values (left(v_orgao, 120), left(v_cargo, 120), left(v_uf, 40), p_origem);
end;
$$;
revoke execute on function public.pedir_inclusao(text, text, text, text) from public;
grant execute on function public.pedir_inclusao(text, text, text, text) to anon, authenticated;

create or replace function public.resolver_pedido_inclusao(p_id bigint, p_resolvido boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not (select privado.eh_admin()) then raise exception 'só admin'; end if;
  update public.pedidos_inclusao set resolvido = p_resolvido where id = p_id;
end;
$$;
revoke execute on function public.resolver_pedido_inclusao(bigint, boolean) from public, anon;
grant execute on function public.resolver_pedido_inclusao(bigint, boolean) to authenticated;
