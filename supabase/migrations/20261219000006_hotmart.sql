-- Pagamento pela Hotmart. Só ACRESCENTA.
-- Cada simulado pago vira um produto na Hotmart. O webhook da Hotmart chama
-- hotmart_processar (só service_role), que guarda a compra e libera ou revoga o acesso.
-- Compra feita antes de criar conta fica pendente e é liberada quando o perfil com o
-- mesmo e-mail é criado.

alter table public.simulados
  add column hotmart_produto_id text unique,
  add column hotmart_checkout text;

create table public.compras_hotmart (
  transacao text primary key,
  produto_id text not null,
  simulado_id text references public.simulados (id) on delete set null,
  email text not null,
  usuario_id uuid references public.perfis (id) on delete set null,
  evento text not null,
  aprovada boolean not null,
  valor_centavos int,
  payload jsonb not null,
  recebido_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index on public.compras_hotmart (lower(email));
create index on public.compras_hotmart (simulado_id);
alter table public.compras_hotmart enable row level security;
revoke all on public.compras_hotmart from anon, authenticated;

create or replace function public.hotmart_processar(p jsonb)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_evento text := p ->> 'event';
  v_transacao text := p #>> '{data,purchase,transaction}';
  v_produto text := p #>> '{data,product,id}';
  v_email text := lower(trim(p #>> '{data,buyer,email}'));
  v_valor numeric := nullif(p #>> '{data,purchase,price,value}', '')::numeric;
  v_aprovada boolean;
  v_simulado text;
  v_usuario uuid;
begin
  if v_evento in ('PURCHASE_APPROVED', 'PURCHASE_COMPLETE') then
    v_aprovada := true;
  elsif v_evento in ('PURCHASE_REFUNDED', 'PURCHASE_CHARGEBACK', 'PURCHASE_CANCELED') then
    v_aprovada := false;
  else
    return 'ignorado';
  end if;
  if v_transacao is null or v_produto is null or v_email is null then
    return 'incompleto';
  end if;

  select id into v_simulado from public.simulados where hotmart_produto_id = v_produto;
  select id into v_usuario from public.perfis where lower(email) = v_email limit 1;

  insert into public.compras_hotmart as c
    (transacao, produto_id, simulado_id, email, usuario_id, evento, aprovada, valor_centavos, payload)
  values (v_transacao, v_produto, v_simulado, v_email, v_usuario, v_evento, v_aprovada,
          round(v_valor * 100)::int, p)
  on conflict (transacao) do update set
    simulado_id = excluded.simulado_id, usuario_id = excluded.usuario_id,
    evento = excluded.evento, aprovada = excluded.aprovada, payload = excluded.payload,
    atualizado_em = now()
  -- Um reembolso não é desfeito por um "aprovado" que chegue atrasado.
  where c.aprovada or not excluded.aprovada or c.evento not in ('PURCHASE_REFUNDED', 'PURCHASE_CHARGEBACK');

  if v_simulado is null then return 'produto_desconhecido'; end if;
  if v_usuario is null then return 'pendente'; end if;

  select aprovada into v_aprovada from public.compras_hotmart where transacao = v_transacao;
  if v_aprovada then
    insert into public.acessos (usuario_id, simulado_id, origem) values (v_usuario, v_simulado, 'compra')
    on conflict do nothing;
    return 'liberado';
  else
    delete from public.acessos where usuario_id = v_usuario and simulado_id = v_simulado and origem = 'compra';
    return 'revogado';
  end if;
end;
$$;
revoke execute on function public.hotmart_processar(jsonb) from public, anon, authenticated;
grant execute on function public.hotmart_processar(jsonb) to service_role;

-- Conta criada depois da compra: libera as compras aprovadas com o mesmo e-mail.
create or replace function public.liberar_compras_pendentes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.compras_hotmart set usuario_id = new.id
  where lower(email) = lower(new.email) and usuario_id is null;
  insert into public.acessos (usuario_id, simulado_id, origem)
  select new.id, simulado_id, 'compra' from public.compras_hotmart
  where usuario_id = new.id and aprovada and simulado_id is not null
  on conflict do nothing;
  return new;
end;
$$;
revoke execute on function public.liberar_compras_pendentes() from public, anon, authenticated;
create trigger perfis_liberar_compras after insert on public.perfis
  for each row execute function public.liberar_compras_pendentes();
