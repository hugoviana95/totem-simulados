-- Um só produto da Hotmart para todos os simulados pagos. Só ACRESCENTA.
-- configuracoes guarda o produto geral (hotmart_produto) e o link do checkout
-- (hotmart_checkout). O link leva ?sck=<id do simulado>, que a Hotmart devolve no
-- webhook (data.purchase.origin.sck). O produto próprio de um simulado continua valendo.

create table public.configuracoes (
  chave text primary key,
  valor text
);
alter table public.configuracoes enable row level security;
revoke all on public.configuracoes from anon, authenticated;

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
  -- Produto geral: o simulado vem no sck (ou xcod) do link do checkout.
  v_codigo text := coalesce(nullif(p #>> '{data,purchase,origin,sck}', ''), nullif(p #>> '{data,purchase,origin,xcod}', ''));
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
  if v_simulado is null and v_produto = (select valor from public.configuracoes where chave = 'hotmart_produto') then
    select id into v_simulado from public.simulados where id = v_codigo and not gratis;
  end if;
  if v_simulado is null then -- reembolso de compra já registrada
    select simulado_id into v_simulado from public.compras_hotmart where transacao = v_transacao;
  end if;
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

