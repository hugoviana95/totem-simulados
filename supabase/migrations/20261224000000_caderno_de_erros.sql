-- Caderno de erros (pedido do Hugo, 23/12/2026). Só aditiva: nada do que já está no ar muda.
-- Projeto: /mnt/project-files/ux/caderno-de-erros-design.md e caderno-de-erros-dev.md.
--
-- 1. Versão da questão em cada resposta: um gatilho grava o hash do enunciado, gabarito e alternativas
--    quando a letra é salva. Assim o caderno sabe se a questão foi reescrita depois da resposta
--    (mesmo id) e não mostra a letra antiga ao lado de um texto que o aluno não viu.
--    salvar_respostas, entregar_tentativa e importar_simulado não mudam.
-- 2. caderno_itens: anotação (regra + diagnóstico), etapa da revisão espaçada e arquivo, por aluno e questão.
-- 3. caderno_revisoes: cada resposta dada na revisão (não entra em nota, média nem ranking).
-- 4. RPCs: caderno_erros, caderno_pendentes, caderno_questao, responder_revisao, salvar_caderno, arquivar_item.
--    Todas só tratam questões que o próprio aluno errou ou deixou em branco numa tentativa ENTREGUE,
--    quando o gabarito já é dele (mesma regra de correcao_tentativa).

-- 1. Versão da questão ----------------------------------------------------------------------------

alter table public.respostas add column if not exists versao_questao text;
comment on column public.respostas.versao_questao is 'Hash da questão (enunciado, gabarito, alternativas) no momento em que a letra foi salva. Nulo nas respostas antigas.';

create or replace function privado.versao_questao(p_questao text)
returns text
language sql
stable
security definer
set search_path to ''
as $$
  select md5(
    coalesce(q.enunciado, '') || '|' || coalesce(q.gabarito, '') || '|' ||
    coalesce((select string_agg(a.letra || ':' || coalesce(a.texto, ''), '|' order by a.letra)
              from public.alternativas a where a.questao_id = q.id), '')
  )
  from public.questoes q where q.id = p_questao;
$$;

create or replace function privado.gravar_versao_resposta()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  if tg_op = 'INSERT' or new.letra is distinct from old.letra then
    begin
      new.versao_questao := privado.versao_questao(new.questao_id);
    exception when others then
      -- Nunca impedir o aluno de salvar a resposta por causa da versão.
      new.versao_questao := null;
    end;
  end if;
  return new;
end;
$$;

drop trigger if exists gravar_versao_resposta on public.respostas;
create trigger gravar_versao_resposta
  before insert or update of letra on public.respostas
  for each row execute function privado.gravar_versao_resposta();

-- 2 e 3. Tabelas -----------------------------------------------------------------------------------

create table if not exists public.caderno_itens (
  usuario_id uuid not null references auth.users (id) on delete cascade,
  questao_id text not null,
  regra text,
  diagnostico text check (diagnostico in ('conteudo', 'atencao', 'pegadinha', 'cansaco')),
  -- 0 = revisão em 24h, 1 = em 7 dias, 2 = em 30 dias.
  etapa smallint not null default 0 check (etapa between 0 and 2),
  proxima_revisao date,
  arquivada_em timestamptz,
  -- Início do ciclo atual. Um erro num simulado entregue depois disto reinicia o ciclo (etapa 0, desarquivada).
  ciclo_desde timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  primary key (usuario_id, questao_id)
);
comment on table public.caderno_itens is 'Caderno de erros: anotação e revisão espaçada por aluno e questão. Escrita só pelas RPCs do caderno.';

create table if not exists public.caderno_revisoes (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references auth.users (id) on delete cascade,
  questao_id text not null,
  letra text not null,
  correta boolean not null,
  versao_questao text,
  respondida_em timestamptz not null default now()
);
create index if not exists caderno_revisoes_usuario on public.caderno_revisoes (usuario_id, questao_id);

alter table public.caderno_itens enable row level security;
alter table public.caderno_revisoes enable row level security;
create policy "caderno_itens do proprio aluno" on public.caderno_itens for select to authenticated using (usuario_id = (select auth.uid()));
create policy "caderno_revisoes do proprio aluno" on public.caderno_revisoes for select to authenticated using (usuario_id = (select auth.uid()));
grant select on public.caderno_itens, public.caderno_revisoes to authenticated;

-- 4. RPCs ------------------------------------------------------------------------------------------

create or replace function privado.hoje_sp()
returns date
language sql
stable
set search_path to ''
as $$ select (now() at time zone 'America/Sao_Paulo')::date $$;

-- Erros do aluno (errou ou deixou em branco em tentativa entregue), com o estado efetivo do caderno.
-- p_cargo nulo = todos os concursos.
create or replace function public.caderno_erros(p_cargo text default null)
returns table (
  questao_id text,
  simulado_id text,
  simulado_titulo text,
  errou_em timestamptz,
  vezes_errou integer,
  disciplina text,
  assunto text,
  topico text,
  regra text,
  diagnostico text,
  etapa smallint,
  proxima_revisao date,
  arquivada boolean,
  atualizada boolean
)
language sql
stable
security definer
set search_path to ''
as $$
  with respondidas as (
    select sq.questao_id, t.simulado_id, t.entregue_em,
           coalesce(r.correta, false) as correta,
           r.letra, r.versao_questao
    from public.tentativas t
    join public.simulados s on s.id = t.simulado_id
    join public.simulado_questoes sq on sq.simulado_id = t.simulado_id
    left join public.respostas r on r.tentativa_id = t.id and r.questao_id = sq.questao_id
    where t.usuario_id = (select auth.uid())
      and t.entregue_em is not null
      and (p_cargo is null or s.cargo_id = p_cargo)
  ),
  erros as (
    select distinct on (e.questao_id)
           e.questao_id, e.simulado_id, e.entregue_em, e.letra, e.versao_questao,
           count(*) over (partition by e.questao_id) as vezes
    from respondidas e
    where not e.correta
    order by e.questao_id, e.entregue_em desc
  )
  select e.questao_id, e.simulado_id, s.titulo, e.entregue_em, e.vezes::integer,
         d.nome, a.nome, q.topico,
         i.regra, i.diagnostico,
         case when vivo then i.etapa else 0::smallint end,
         case when vivo then i.proxima_revisao else ((e.entregue_em at time zone 'America/Sao_Paulo')::date + 1) end,
         case when vivo then i.arquivada_em is not null else false end,
         (not vivo) and e.letra is not null and e.versao_questao is distinct from privado.versao_questao(e.questao_id)
  from erros e
  join public.questoes q on q.id = e.questao_id
  join public.simulados s on s.id = e.simulado_id
  left join public.disciplinas d on d.id = q.disciplina_id
  left join public.assuntos a on a.id = q.assunto_id
  left join public.caderno_itens i on i.usuario_id = (select auth.uid()) and i.questao_id = e.questao_id
  cross join lateral (select i.usuario_id is not null and i.ciclo_desde >= e.entregue_em as vivo) v
  order by 12, e.entregue_em desc;
$$;

-- Para o selo do menu: quantas vencem hoje (atrasadas incluídas) e quantas delas estão atrasadas.
create or replace function public.caderno_pendentes(p_cargo text default null)
returns table (hoje integer, atrasadas integer)
language sql
stable
security definer
set search_path to ''
as $$
  select count(*) filter (where c.proxima_revisao <= privado.hoje_sp())::integer,
         count(*) filter (where c.proxima_revisao < privado.hoje_sp())::integer
  from public.caderno_erros(p_cargo) c
  where not c.arquivada and not c.atualizada;
$$;

-- Garante que a questão está no caderno do aluno (errou numa tentativa entregue).
create or replace function privado.caderno_erro_ultimo(p_questao text)
returns timestamptz
language sql
stable
security definer
set search_path to ''
as $$
  select max(t.entregue_em)
  from public.tentativas t
  join public.simulado_questoes sq on sq.simulado_id = t.simulado_id and sq.questao_id = p_questao
  left join public.respostas r on r.tentativa_id = t.id and r.questao_id = p_questao
  where t.usuario_id = (select auth.uid()) and t.entregue_em is not null and coalesce(r.correta, false) = false;
$$;

-- Cria ou atualiza a linha do aluno, reiniciando o ciclo se houve erro depois do ciclo atual.
create or replace function privado.caderno_linha(p_questao text)
returns public.caderno_itens
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_erro timestamptz := privado.caderno_erro_ultimo(p_questao);
  v_linha public.caderno_itens;
begin
  if (select auth.uid()) is null or v_erro is null then
    raise exception 'fora_do_caderno' using errcode = '42501';
  end if;
  insert into public.caderno_itens as i (usuario_id, questao_id, etapa, proxima_revisao, ciclo_desde)
  values ((select auth.uid()), p_questao, 0, (v_erro at time zone 'America/Sao_Paulo')::date + 1, now())
  on conflict (usuario_id, questao_id) do update
    set etapa = case when i.ciclo_desde < v_erro then 0 else i.etapa end,
        proxima_revisao = case when i.ciclo_desde < v_erro then (v_erro at time zone 'America/Sao_Paulo')::date + 1 else i.proxima_revisao end,
        arquivada_em = case when i.ciclo_desde < v_erro then null else i.arquivada_em end,
        ciclo_desde = case when i.ciclo_desde < v_erro then now() else i.ciclo_desde end
  returning * into v_linha;
  return v_linha;
end;
$$;

-- Texto da questão para refazer, SEM gabarito nem comentário.
create or replace function public.caderno_questao(p_questao text)
returns table (enunciado text, alternativas jsonb, texto_titulo text, texto_conteudo text, texto_fonte text)
language plpgsql
stable
security definer
set search_path to ''
as $$
begin
  if privado.caderno_erro_ultimo(p_questao) is null then
    raise exception 'fora_do_caderno' using errcode = '42501';
  end if;
  return query
  select q.enunciado,
         coalesce((select jsonb_agg(jsonb_build_object('letra', a.letra, 'texto', a.texto) order by a.letra)
                   from public.alternativas a where a.questao_id = q.id), '[]'::jsonb),
         tb.titulo, tb.conteudo, tb.fonte
  from public.questoes q
  left join public.textos_base tb on tb.id = q.texto_base_id
  where q.id = p_questao;
end;
$$;

-- Resposta na revisão: devolve se acertou, a certa e o comentário, e avança ou reinicia o ciclo.
create or replace function public.responder_revisao(p_questao text, p_letra text)
returns table (correta boolean, gabarito text, comentario text, etapa smallint, proxima_revisao date, arquivada boolean)
language plpgsql
security definer
set search_path to ''
as $$
declare
  v_linha public.caderno_itens := privado.caderno_linha(p_questao);
  v_gabarito text;
  v_comentario text;
  v_certa boolean;
  v_hoje date := privado.hoje_sp();
begin
  select q.gabarito, q.comentario into v_gabarito, v_comentario from public.questoes q where q.id = p_questao;
  v_certa := upper(p_letra) = upper(v_gabarito);
  insert into public.caderno_revisoes (usuario_id, questao_id, letra, correta, versao_questao)
  values ((select auth.uid()), p_questao, upper(p_letra), v_certa, privado.versao_questao(p_questao));

  update public.caderno_itens i
     set etapa = case when not v_certa then 0 when v_linha.etapa < 2 then v_linha.etapa + 1 else 2 end,
         proxima_revisao = case
           when not v_certa then v_hoje + 1
           when v_linha.etapa = 0 then v_hoje + 7
           when v_linha.etapa = 1 then v_hoje + 30
           else i.proxima_revisao end,
         arquivada_em = case when v_certa and v_linha.etapa = 2 then now() else null end,
         ciclo_desde = greatest(i.ciclo_desde, now()),
         atualizado_em = now()
   where i.usuario_id = (select auth.uid()) and i.questao_id = p_questao
  returning i.* into v_linha;

  return query select v_certa, v_gabarito, v_comentario, v_linha.etapa, v_linha.proxima_revisao, v_linha.arquivada_em is not null;
end;
$$;

-- Anotação: regra com as palavras do aluno e diagnóstico.
create or replace function public.salvar_caderno(p_questao text, p_regra text, p_diagnostico text)
returns void
language plpgsql
security definer
set search_path to ''
as $$
begin
  perform privado.caderno_linha(p_questao);
  update public.caderno_itens
     set regra = nullif(left(btrim(coalesce(p_regra, '')), 2000), ''),
         diagnostico = nullif(p_diagnostico, ''),
         atualizado_em = now()
   where usuario_id = (select auth.uid()) and questao_id = p_questao;
end;
$$;

-- Arquivar ou trazer de volta. "Desfazer" logo depois de arquivar volta ao estado anterior;
-- "Trazer de volta" (p_reiniciar) volta para a etapa de 24h.
create or replace function public.arquivar_item(p_questao text, p_arquivar boolean, p_reiniciar boolean default false)
returns void
language plpgsql
security definer
set search_path to ''
as $$
begin
  perform privado.caderno_linha(p_questao);
  update public.caderno_itens
     set arquivada_em = case when p_arquivar then now() else null end,
         etapa = case when not p_arquivar and p_reiniciar then 0 else etapa end,
         proxima_revisao = case when not p_arquivar and p_reiniciar then privado.hoje_sp() + 1 else proxima_revisao end,
         atualizado_em = now()
   where usuario_id = (select auth.uid()) and questao_id = p_questao;
end;
$$;

revoke all on function public.caderno_erros(text), public.caderno_pendentes(text), public.caderno_questao(text),
  public.responder_revisao(text, text), public.salvar_caderno(text, text, text), public.arquivar_item(text, boolean, boolean) from public, anon;
grant execute on function public.caderno_erros(text), public.caderno_pendentes(text), public.caderno_questao(text),
  public.responder_revisao(text, text), public.salvar_caderno(text, text, text), public.arquivar_item(text, boolean, boolean) to authenticated;
revoke all on function privado.versao_questao(text), privado.caderno_erro_ultimo(text), privado.caderno_linha(text) from public, anon, authenticated;

-- Correção (gabarito + comentário) para anotar pela lista: só questão errada em tentativa entregue do próprio aluno.
create or replace function public.caderno_correcao(p_questao text)
returns table (gabarito text, comentario text)
language plpgsql stable security definer set search_path to ''
as $$
begin
  if privado.caderno_erro_ultimo(p_questao) is null then
    raise exception 'fora_do_caderno' using errcode = '42501';
  end if;
  return query select q.gabarito, q.comentario from public.questoes q where q.id = p_questao;
end;
$$;
revoke all on function public.caderno_correcao(text) from public, anon;
grant execute on function public.caderno_correcao(text) to authenticated;
