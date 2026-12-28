-- Pacote "leve todos com desconto" (Hugo, 28/12/2026): o pacote é o que ainda falta ao aluno no cargo.
-- Com simulados extras, o mesmo aluno pode comprar mais de um pacote do mesmo cargo e fase.
-- Só tira o índice que impedia isso; nenhum dado muda.
drop index if exists public.pedidos_um_pacote_pago;

comment on column public.config_vendas.simulados_por_pacote is 'Sem uso desde 28/12/2026: o pacote leva todos os simulados que faltam ao aluno (mínimo 2).';
