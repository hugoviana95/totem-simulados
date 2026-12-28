-- Corrige a migração de pacotes: pedidos.simulado_id ainda era NOT NULL, e a regra pedidos_pacote_completo
-- exige simulado_id nulo no pacote, então nenhum pedido de pacote era gravado. O avulso continua exigindo o simulado.
alter table public.pedidos alter column simulado_id drop not null;
alter table public.pedidos add constraint pedidos_avulso_tem_simulado check (tipo <> 'avulso' or simulado_id is not null);
