-- Fim dos créditos: o aluno compra o acesso a cada simulado (avulso).
-- Esta parte só ACRESCENTA (pode ir para o banco antes do código chegar à main).
-- A limpeza (apagar pacotes, créditos e colunas antigas) fica em 20261218000001.

-- Preço de cada simulado, em centavos. Simulado grátis ignora o preço.
alter table public.simulados
  add column preco_centavos int not null default 999 check (preco_centavos > 0);

-- O pedido passa a ser de um simulado.
alter table public.pedidos
  add column simulado_id text references public.simulados (id);
create index on public.pedidos (simulado_id);
-- Um pedido pago por aluno e simulado.
create unique index pedidos_um_pago_por_simulado
  on public.pedidos (usuario_id, simulado_id) where status = 'pago';

-- Origem do acesso: 'compra' no lugar de 'credito'.
alter table public.acessos drop constraint acessos_origem_check;
update public.acessos set origem = 'compra' where origem = 'credito';
alter table public.acessos
  add constraint acessos_origem_check check (origem in ('gratis', 'compra', 'cortesia'));

-- Libera só simulado grátis. Pago é liberado quando o pagamento do pedido for confirmado
-- (webhook do Pix, com a chave de serviço). Devolve a origem do acesso.
create or replace function public.liberar_simulado(p_simulado text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
  v_sim public.simulados;
  v_origem text;
begin
  if v_uid is null then
    raise exception 'login_necessario' using errcode = '28000';
  end if;

  select * into v_sim from public.simulados where id = p_simulado and publicado;
  if not found then
    raise exception 'simulado_indisponivel' using errcode = 'P0002';
  end if;

  select origem into v_origem from public.acessos where usuario_id = v_uid and simulado_id = p_simulado;
  if found then
    return v_origem;
  end if;

  if not v_sim.gratis then
    raise exception 'compra_necessaria' using errcode = 'P0001';
  end if;

  insert into public.acessos (usuario_id, simulado_id, origem) values (v_uid, p_simulado, 'gratis')
  on conflict do nothing;
  return 'gratis';
end;
$$;
revoke execute on function public.liberar_simulado(text) from public, anon;
grant execute on function public.liberar_simulado(text) to authenticated;
