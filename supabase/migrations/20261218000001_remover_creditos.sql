-- Limpeza do modelo de créditos (DESTRUTIVA: aplicar só depois que o código sem créditos estiver na main).
-- Apaga: visão saldos_creditos, tabelas creditos_extrato e pacotes,
-- colunas pedidos.pacote_id, pedidos.creditos e simulados.preco_creditos.

drop view if exists public.saldos_creditos;
drop table if exists public.creditos_extrato;

alter table public.pedidos drop column if exists pacote_id;
alter table public.pedidos drop column if exists creditos;
-- Pedidos antigos não existem; daqui em diante todo pedido é de um simulado.
alter table public.pedidos alter column simulado_id set not null;

drop table if exists public.pacotes;

alter table public.simulados drop column if exists preco_creditos;
