-- Pacotes de simulados (Hugo, 27/12/2026). Só acrescenta: a produção continua vendendo avulso como hoje.
--
-- Pacote = os 3 primeiros simulados pagos de um cargo numa fase (pré ou pós-edital), sem o Simulado 1
-- (o grátis da conta). Preço = soma dos avulsos menos o desconto de config_vendas. Quem já comprou
-- simulados do pacote paga a diferença; quem comprou o pacote pré paga preco_pos_com_pre_centavos no pós.
-- O valor é sempre calculado no servidor (src/lib/pacotes.ts) e gravado no pedido antes do Pix.

-- Preços editáveis sem deploy (uma linha só).
create table public.config_vendas (
  id boolean primary key default true check (id),
  desconto_pacote_pct int not null default 10 check (desconto_pacote_pct between 0 and 90),
  preco_pos_com_pre_centavos int not null default 1999 check (preco_pos_com_pre_centavos > 0),
  simulados_por_pacote int not null default 3 check (simulados_por_pacote >= 2),
  atualizado_em timestamptz not null default now()
);
insert into public.config_vendas default values;
alter table public.config_vendas enable row level security;
create policy "config_vendas: todos leem" on public.config_vendas for select to anon, authenticated using (true);
grant select on public.config_vendas to anon, authenticated;

-- Pedido de pacote: simulado_id fica nulo e a lista do que será liberado vai em simulados_pacote.
alter table public.pedidos
  add column tipo text not null default 'avulso' check (tipo in ('avulso', 'pacote')),
  add column cargo_id text references public.cargos (id),
  add column fase text check (fase in ('pre-edital', 'pos-edital')),
  add column simulados_pacote text[];
alter table public.pedidos add constraint pedidos_pacote_completo check (
  tipo = 'avulso' or (cargo_id is not null and fase is not null and simulado_id is null and cardinality(simulados_pacote) > 0)
);
create unique index pedidos_um_pacote_pago on public.pedidos (usuario_id, cargo_id, fase) where status = 'pago' and tipo = 'pacote';

-- "Quero mais um simulado deste concurso": um pedido por aluno, cargo e fase. Só o próprio aluno e o admin leem.
create table public.pedidos_mais_simulados (
  usuario_id uuid not null references public.perfis (id) on delete cascade,
  cargo_id text not null references public.cargos (id) on delete cascade,
  fase text not null check (fase in ('pre-edital', 'pos-edital')),
  criado_em timestamptz not null default now(),
  primary key (usuario_id, cargo_id, fase)
);
alter table public.pedidos_mais_simulados enable row level security;
create policy "ver os próprios pedidos de simulado extra ou admin vê todos"
  on public.pedidos_mais_simulados for select to authenticated
  using (usuario_id = (select auth.uid()) or (select privado.eh_admin()));

create or replace function public.pedir_mais_simulado(p_cargo text, p_fase text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'login_necessario' using errcode = '28000';
  end if;
  if p_fase not in ('pre-edital', 'pos-edital') or not exists (select 1 from public.cargos where id = p_cargo) then
    raise exception 'pedido_invalido' using errcode = '22023';
  end if;
  insert into public.pedidos_mais_simulados (usuario_id, cargo_id, fase) values (auth.uid(), p_cargo, p_fase)
  on conflict do nothing;
end;
$$;
revoke execute on function public.pedir_mais_simulado(text, text) from public, anon;
grant execute on function public.pedir_mais_simulado(text, text) to authenticated;
