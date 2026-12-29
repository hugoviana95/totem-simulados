-- Provas de Certo ou Errado (Cebraspe), a começar pela PM AL (29/12/2026). Só aditiva.
-- Item com formato 'certo_errado' tem as alternativas C (Certo) e E (Errado); cada erro nele desconta 1 ponto,
-- em branco vale 0. Na múltipla escolha nada muda (erro não desconta).
-- tentativas.pontos = acertos menos os erros que descontam; nota = 100 * pontos / itens (pode ser negativa).

alter table public.questoes drop constraint questoes_formato_check;
alter table public.questoes add constraint questoes_formato_check
  check (formato = any (array['assertiva_unica', 'julgamento_itens', 'certo_errado']));
alter table public.questoes add constraint questoes_certo_errado_gabarito
  check (formato is distinct from 'certo_errado' or gabarito in ('C', 'E'));

alter table public.tentativas add column if not exists pontos numeric;
update public.tentativas set pontos = acertos where entregue_em is not null and pontos is null;

create or replace function public.entregar_tentativa(p_tentativa uuid)
returns public.tentativas
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_t public.tentativas;
  v_total int;
  v_acertos int;
  v_branco int;
  v_descontos int;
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
  select count(*), count(*) filter (where r.correta), count(*) filter (where r.letra is null),
         count(*) filter (where r.letra is not null and not r.correta and q.formato = 'certo_errado')
  into v_total, v_acertos, v_branco, v_descontos
  from public.respostas r join public.questoes q on q.id = r.questao_id
  where r.tentativa_id = p_tentativa;
  update public.tentativas
  set entregue_em = now(),
      duracao_seg = floor(extract(epoch from now() - iniciada_em))::int,
      acertos = v_acertos,
      em_branco = v_branco,
      erros = v_total - v_acertos - v_branco,
      pontos = v_acertos - v_descontos,
      nota = case when v_total > 0 then round(100.0 * (v_acertos - v_descontos) / v_total, 2) else 0 end
  where id = p_tentativa
  returning * into v_t;
  return v_t;
end;
$function$;

-- Página do aluno no admin: erradas e formato, para a etiqueta com desconto.
create or replace function public.admin_aluno(p_usuario uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path to ''
as $$
declare
  r jsonb;
begin
  if not (select privado.eh_admin()) then
    raise exception 'só para admin' using errcode = '42501';
  end if;
  if not exists (select 1 from public.perfis where id = p_usuario) then
    return null;
  end if;

  select jsonb_build_object(
    'perfil', (
      select jsonb_build_object(
        'id', p.id, 'nome', p.nome, 'email', p.email, 'whatsapp', p.whatsapp, 'aceita_avisos', p.aceita_avisos,
        'papel', p.papel, 'criado_em', p.criado_em, 'cargo_alvo', p.cargo_alvo,
        'cargo_alvo_nome', privado.rotulo_cargo(p.cargo_alvo),
        'ultimo_login', u.last_sign_in_at, 'email_confirmado_em', u.email_confirmed_at,
        'provedores', coalesce(u.raw_app_meta_data -> 'providers', '[]'::jsonb)
      )
      from public.perfis p left join auth.users u on u.id = p.id
      where p.id = p_usuario
    ),
    'dias_uso', coalesce((
      select jsonb_agg(jsonb_build_object('dia', d.dia, 'primeiro', d.primeiro, 'ultimo', d.ultimo) order by d.dia desc)
      from public.dias_uso d where d.usuario_id = p_usuario
    ), '[]'::jsonb),
    'origem', (
      select jsonb_build_object(
        'utm_source', o.utm_source, 'utm_medium', o.utm_medium, 'utm_campaign', o.utm_campaign,
        'utm_content', o.utm_content, 'utm_term', o.utm_term,
        'anuncio_google', o.gclid is not null, 'anuncio_meta', o.fbclid is not null,
        'pagina_entrada', o.pagina_entrada, 'referencia', o.referencia,
        'primeira_visita', o.primeira_visita, 'criado_em', o.criado_em
      )
      from public.origens_conta o where o.usuario_id = p_usuario
    ),
    'acessos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'simulado_id', a.simulado_id, 'titulo', s.titulo, 'cargo_id', s.cargo_id, 'cargo', privado.rotulo_cargo(c.id),
        'fase', s.fase, 'origem', a.origem, 'criado_em', a.criado_em
      ) order by a.criado_em desc)
      from public.acessos a
      left join public.simulados s on s.id = a.simulado_id
      left join public.cargos c on c.id = s.cargo_id
      where a.usuario_id = p_usuario
    ), '[]'::jsonb),
    'tentativas', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', t.id, 'simulado_id', t.simulado_id, 'titulo', s.titulo, 'cargo', privado.rotulo_cargo(c.id),
        'iniciada_em', t.iniciada_em, 'entregue_em', t.entregue_em, 'duracao_seg', t.duracao_seg,
        'acertos', t.acertos, 'erros', t.erros, 'em_branco', t.em_branco, 'nota', t.nota,
        'corretas', coalesce((
          select jsonb_agg(rs.questao_id) from public.respostas rs where rs.tentativa_id = t.id and rs.correta
        ), '[]'::jsonb),
        'erradas', coalesce((
          select jsonb_agg(rs.questao_id) from public.respostas rs
          where rs.tentativa_id = t.id and rs.letra is not null and not coalesce(rs.correta, false)
        ), '[]'::jsonb),
        'pontos', t.pontos
      ) order by t.iniciada_em desc)
      from public.tentativas t
      left join public.simulados s on s.id = t.simulado_id
      left join public.cargos c on c.id = s.cargo_id
      where t.usuario_id = p_usuario
    ), '[]'::jsonb),
    -- Questões e regra de aprovação dos simulados que ele fez, para a etiqueta frente ao mínimo do edital.
    'simulados', coalesce((
      select jsonb_object_agg(s.id, jsonb_build_object(
        'regra', c.regra_aprovacao,
        'questoes', coalesce((
          select jsonb_agg(jsonb_build_object('id', sq.questao_id, 'prova', sq.prova, 'disciplina', q.disciplina_id, 'formato', q.formato))
          from public.simulado_questoes sq join public.questoes q on q.id = sq.questao_id
          where sq.simulado_id = s.id
        ), '[]'::jsonb)
      ))
      from public.simulados s left join public.cargos c on c.id = s.cargo_id
      where s.id in (select t.simulado_id from public.tentativas t where t.usuario_id = p_usuario and t.entregue_em is not null)
    ), '{}'::jsonb),
    'desempenho', coalesce((
      select jsonb_agg(x order by x.questoes desc) from (
        select d.nome as disciplina, count(*)::int as questoes,
          (count(*) filter (where r2.correta))::int as acertos,
          round(avg(r2.tempo_seg) filter (where r2.tempo_seg > 0), 1) as tempo_medio_seg
        from public.respostas r2
        join public.tentativas t2 on t2.id = r2.tentativa_id and t2.entregue_em is not null
        join public.questoes q2 on q2.id = r2.questao_id
        join public.disciplinas d on d.id = q2.disciplina_id
        where t2.usuario_id = p_usuario
        group by d.nome
      ) x
    ), '[]'::jsonb),
    'pedidos', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', pe.id, 'tipo', pe.tipo, 'simulado_id', pe.simulado_id, 'titulo', s.titulo,
        'cargo', privado.rotulo_cargo(c.id), 'fase', pe.fase, 'qtd_pacote', coalesce(array_length(pe.simulados_pacote, 1), 0),
        'valor_centavos', pe.valor_centavos, 'status', pe.status, 'criado_em', pe.criado_em,
        'pix_expira_em', pe.pix_expira_em, 'pago_em', pe.pago_em, 'mp_pagamento_id', pe.mp_pagamento_id,
        'meta_compra_em', pe.meta_compra_em
      ) order by pe.criado_em desc)
      from public.pedidos pe
      left join public.simulados s on s.id = pe.simulado_id
      left join public.cargos c on c.id = coalesce(pe.cargo_id, s.cargo_id)
      where pe.usuario_id = p_usuario
    ), '[]'::jsonb),
    'caderno', jsonb_build_object(
      'itens', (select count(*) from public.caderno_itens ci where ci.usuario_id = p_usuario),
      'ativos', (select count(*) from public.caderno_itens ci where ci.usuario_id = p_usuario and ci.arquivada_em is null),
      'arquivados', (select count(*) from public.caderno_itens ci where ci.usuario_id = p_usuario and ci.arquivada_em is not null),
      'com_regra', (select count(*) from public.caderno_itens ci where ci.usuario_id = p_usuario and coalesce(ci.regra, '') <> ''),
      'ultima_mudanca', (select max(ci.atualizado_em) from public.caderno_itens ci where ci.usuario_id = p_usuario),
      'revisoes', (select count(*) from public.caderno_revisoes cr where cr.usuario_id = p_usuario),
      'revisoes_certas', (select count(*) from public.caderno_revisoes cr where cr.usuario_id = p_usuario and cr.correta),
      'ultima_revisao', (select max(cr.respondida_em) from public.caderno_revisoes cr where cr.usuario_id = p_usuario)
    ),
    'avaliacoes', coalesce((
      select jsonb_agg(jsonb_build_object(
        'titulo', s.titulo, 'cargo', privado.rotulo_cargo(c.id), 'estrelas', av.estrelas, 'comentario', av.comentario,
        'criado_em', av.criado_em, 'atualizado_em', av.atualizado_em
      ) order by av.criado_em desc)
      from public.avaliacoes av
      left join public.simulados s on s.id = av.simulado_id
      left join public.cargos c on c.id = s.cargo_id
      where av.usuario_id = p_usuario
    ), '[]'::jsonb),
    'erros_reportados', coalesce((
      select jsonb_agg(jsonb_build_object(
        'questao_id', e.questao_id, 'numero', qe.numero, 'titulo', se.titulo, 'cargo', privado.rotulo_cargo(se.cargo_id),
        'tipo', e.tipo, 'descricao', e.descricao, 'resolvido', e.resolvido, 'criado_em', e.criado_em
      ) order by e.criado_em desc)
      from public.erros_reportados e
      left join public.questoes qe on qe.id = e.questao_id
      left join public.simulados se on se.id = qe.simulado_id
      where e.usuario_id = p_usuario
    ), '[]'::jsonb),
    'quero_mais', coalesce((
      select jsonb_agg(jsonb_build_object('cargo', privado.rotulo_cargo(c.id), 'fase', m.fase, 'criado_em', m.criado_em) order by m.criado_em desc)
      from public.pedidos_mais_simulados m left join public.cargos c on c.id = m.cargo_id
      where m.usuario_id = p_usuario
    ), '[]'::jsonb)
  ) into r;
  return r;
end;
$$;

revoke all on function public.admin_aluno(uuid) from public, anon;
grant execute on function public.admin_aluno(uuid) to authenticated;
