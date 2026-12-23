-- Banco de questões, etapa 1: curadoria (pedido do Hugo, 22/12/2026).
-- Só acrescenta colunas. Nada muda nos simulados já publicados nem nas respostas dos alunos.
-- Toda questão começa "pendente"; só "aprovada" poderá entrar em simulado novo (montagem por receita, etapa 2).
-- "excluida" tira a questão de simulados novos, mas ela continua nos simulados em que já está.
alter table public.questoes
  add column if not exists curadoria text not null default 'pendente'
    check (curadoria in ('pendente', 'aprovada', 'excluida')),
  add column if not exists curadoria_em timestamptz,
  add column if not exists curadoria_por uuid references auth.users (id) on delete set null,
  add column if not exists curadoria_nota text;

create index if not exists questoes_curadoria_idx on public.questoes (curadoria);

-- Os alunos não veem essas colunas (os grants de coluna de questoes continuam os mesmos).
-- Leitura e escrita só pelo admin, no servidor, com a chave secreta depois de exigirAdmin().
