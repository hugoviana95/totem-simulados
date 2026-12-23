-- Banco de questões, etapa 2 (Hugo, 23/12/2026): a mesma questão pode entrar em vários simulados,
-- e cada cargo tem uma receita (quantas questões por prova, matéria e dificuldade).
-- Só acréscimos: questoes.simulado_id continua (é o simulado de origem). As funções abaixo passam a ler
-- a ligação simulado_questoes, que é preenchida com as questões atuais; o resultado para os simulados
-- já publicados é o mesmo (mesmas questões, mesma numeração).

create table if not exists public.simulado_questoes (
  simulado_id text not null references public.simulados (id) on delete cascade,
  questao_id text not null references public.questoes (id) on delete cascade,
  numero int not null,
  prova text,
  primary key (simulado_id, questao_id)
);
create index if not exists simulado_questoes_questao_idx on public.simulado_questoes (questao_id);

insert into public.simulado_questoes (simulado_id, questao_id, numero, prova)
select simulado_id, id, numero, prova from public.questoes
on conflict (simulado_id, questao_id) do nothing;

-- Questão importada pelo JSON (importar_simulado) entra sozinha no simulado de origem.
create or replace function privado.ligar_questao_origem()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.simulado_questoes (simulado_id, questao_id, numero, prova)
  values (new.simulado_id, new.id, new.numero, new.prova)
  on conflict (simulado_id, questao_id) do update set numero = excluded.numero, prova = excluded.prova;
  return new;
end;
$$;
drop trigger if exists questoes_ligar_origem on public.questoes;
create trigger questoes_ligar_origem after insert or update of simulado_id, numero, prova on public.questoes
for each row execute function privado.ligar_questao_origem();

alter table public.simulado_questoes enable row level security;
revoke all on public.simulado_questoes from anon, authenticated;
grant select on public.simulado_questoes to authenticated;
create policy "ligações de simulado liberado" on public.simulado_questoes for select to authenticated
  using ((select privado.tem_acesso(simulado_id)));

-- Quem liberou um simulado vê as questões dele, mesmo as que vieram de outro simulado.
create policy "questões de simulado liberado (ligação)" on public.questoes for select to authenticated
  using (exists (select 1 from public.simulado_questoes sq where sq.questao_id = questoes.id and privado.tem_acesso(sq.simulado_id)));
create policy "textos de simulado liberado (ligação)" on public.textos_base for select to authenticated
  using (exists (
    select 1 from public.questoes q join public.simulado_questoes sq on sq.questao_id = q.id
    where q.texto_base_id = textos_base.id and privado.tem_acesso(sq.simulado_id)
  ));

-- As funções da prova passam a usar a ligação.
create or replace function public.correcao_tentativa(p_tentativa uuid)
returns table (questao_id text, numero int, gabarito text, comentario text, justificativas jsonb)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.tentativas t
    where t.id = p_tentativa and t.entregue_em is not null
      and (t.usuario_id = (select auth.uid()) or (select privado.eh_admin()))
  ) then
    raise exception 'correcao_indisponivel' using errcode = '42501';
  end if;
  return query
  select q.id, sq.numero, q.gabarito, q.comentario,
         coalesce((select jsonb_object_agg(a.letra, a.justificativa) from public.alternativas a where a.questao_id = q.id), '{}'::jsonb)
  from public.tentativas t
  join public.simulado_questoes sq on sq.simulado_id = t.simulado_id
  join public.questoes q on q.id = sq.questao_id
  where t.id = p_tentativa
  order by sq.numero;
end;
$$;

create or replace function public.entregar_tentativa(p_tentativa uuid)
returns public.tentativas
language plpgsql security definer set search_path = ''
as $$
declare
  v_t public.tentativas;
  v_total int;
  v_acertos int;
  v_branco int;
begin
  select * into v_t from public.tentativas
  where id = p_tentativa and usuario_id = (select auth.uid())
  for update;
  if not found then
    raise exception 'tentativa_nao_encontrada' using errcode = 'P0002';
  end if;
  if v_t.entregue_em is not null then
    return v_t;
  end if;

  insert into public.respostas (tentativa_id, questao_id)
  select p_tentativa, sq.questao_id from public.simulado_questoes sq where sq.simulado_id = v_t.simulado_id
  on conflict do nothing;

  update public.respostas r
  set correta = (r.letra is not null and r.letra = q.gabarito)
  from public.questoes q
  where r.tentativa_id = p_tentativa and q.id = r.questao_id;

  select count(*), count(*) filter (where correta), count(*) filter (where letra is null)
  into v_total, v_acertos, v_branco
  from public.respostas where tentativa_id = p_tentativa;

  update public.tentativas
  set entregue_em = now(),
      duracao_seg = floor(extract(epoch from now() - iniciada_em))::int,
      acertos = v_acertos,
      em_branco = v_branco,
      erros = v_total - v_acertos - v_branco,
      nota = case when v_total > 0 then round(100.0 * v_acertos / v_total, 2) else 0 end
  where id = p_tentativa
  returning * into v_t;
  return v_t;
end;
$$;

create or replace function public.salvar_respostas(p_tentativa uuid, p_respostas jsonb)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_t public.tentativas;
  v_max int;
begin
  select * into v_t from public.tentativas
  where id = p_tentativa and usuario_id = (select auth.uid());
  if not found then
    raise exception 'tentativa_nao_encontrada' using errcode = 'P0002';
  end if;
  if v_t.entregue_em is not null then
    raise exception 'tentativa_entregue' using errcode = 'P0001';
  end if;

  v_max := ceil(extract(epoch from now() - v_t.iniciada_em))::int + 5;

  insert into public.respostas as r (tentativa_id, questao_id, letra, revisar, tempo_seg, atualizado_em)
  select p_tentativa, sq.questao_id, nullif(e ->> 'letra', ''),
    coalesce((e ->> 'revisar')::boolean, false),
    least(greatest(coalesce((e ->> 'tempo_seg')::int, 0), 0), v_max),
    now()
  from jsonb_array_elements(p_respostas) e
  join public.simulado_questoes sq on sq.questao_id = e ->> 'questao_id' and sq.simulado_id = v_t.simulado_id
  on conflict (tentativa_id, questao_id) do update
    set letra = excluded.letra,
        revisar = excluded.revisar,
        tempo_seg = greatest(r.tempo_seg, excluded.tempo_seg),
        atualizado_em = now();
end;
$$;

create or replace function public.reportar_erro(p_questao text, p_tipo text, p_descricao text default null)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  v_usuario uuid := auth.uid();
begin
  if v_usuario is null then raise exception 'login necessário'; end if;
  if not exists (
    select 1 from public.simulado_questoes sq
    join public.tentativas t on t.simulado_id = sq.simulado_id
    where sq.questao_id = p_questao and t.usuario_id = v_usuario and t.entregue_em is not null
  ) then
    raise exception 'questão não encontrada';
  end if;
  if (select count(*) from public.erros_reportados
      where usuario_id = v_usuario and criado_em > now() - interval '1 day') >= 30 then
    raise exception 'muitos reportes hoje';
  end if;
  insert into public.erros_reportados (questao_id, usuario_id, tipo, descricao)
  values (p_questao, v_usuario, p_tipo, nullif(left(trim(coalesce(p_descricao, '')), 1000), ''));
end;
$$;

-- Receita de cada cargo: itens [{prova, disciplina_id, facil, media, dificil}], banca e UF opcionais.
create table if not exists public.receitas (
  cargo_id text primary key references public.cargos (id) on delete cascade,
  banca text,
  uf text,
  itens jsonb not null default '[]',
  atualizado_em timestamptz not null default now()
);
alter table public.receitas enable row level security;
revoke all on public.receitas from anon, authenticated;
-- Sem grants: só o admin, no servidor, com a chave secreta.
