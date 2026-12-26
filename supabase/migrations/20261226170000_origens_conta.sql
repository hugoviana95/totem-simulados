-- Origem de cada conta nova (de qual anúncio ou site a pessoa veio), para medir as campanhas.
-- Só acrescenta. Gravada pelo servidor (chave secreta) no cadastro; o aluno não lê nem escreve; o admin lê.
create table public.origens_conta (
  usuario_id uuid primary key references auth.users (id) on delete cascade,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  utm_term text,
  gclid text,
  fbclid text,
  pagina_entrada text,
  referencia text,
  primeira_visita timestamptz,
  criado_em timestamptz not null default now()
);

alter table public.origens_conta enable row level security;

create policy "origens_conta: só o admin lê"
  on public.origens_conta for select to authenticated
  using ((select privado.eh_admin()));

revoke all on public.origens_conta from anon, authenticated;
grant select on public.origens_conta to authenticated;
