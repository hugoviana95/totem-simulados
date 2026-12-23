-- Status do certame (pedido do Hugo, 23/12): só 3 valores. concursos.situacao fica como está, porque a produção ainda o lê.
-- previa = aparece no site de testes antes de o Hugo liberar (visivel continua falso, então a produção não mostra).
-- Aditiva: nada é apagado.
alter table public.concursos add column if not exists status text
  check (status in ('autorizado', 'banca_contratada', 'edital_publicado'));
alter table public.concursos add column if not exists previa boolean not null default false;

update public.concursos set status = 'edital_publicado'
  where id in ('pm-sp-2027', 'pcpe-2026', 'ppen-pe-2026', 'cbmpe-2026', 'pc-ac-2026', 'pmerj-cfo-2027');
update public.concursos set status = 'banca_contratada' where id = 'pmpr-pre';
update public.concursos set status = 'autorizado' where id in ('pmba-pre', 'cbmba-pre');

-- Nome curto dos órgãos novos, no mesmo padrão dos atuais.
update public.orgaos set nome_curto = v.n from (values
  ('pmpe', 'PM PE'), ('pcto', 'PC TO'), ('pmac', 'PM AC'), ('pppb', 'Polícia Penal PB'),
  ('pcdf', 'PC DF'), ('pcpa', 'PC PA')
) v(id, n) where orgaos.id = v.id and orgaos.nome_curto is null;

-- Confirmados por fonte oficial (fichas/certames-status.md): aparecem na testes (previa), não na produção.
insert into public.concursos (id, orgao, orgao_curto, banca_id, uf, ano, situacao, visivel, inscricoes_ate, orgao_id, status, previa) values
  ('pcto-2026', 'Polícia Civil do Tocantins', 'PC TO', 'cebraspe', 'TO', 2026, 'aberto', false, '2027-02-01', 'pcto', 'edital_publicado', true),
  ('pmpe-2026', 'Polícia Militar de Pernambuco', 'PM PE', 'aocp', 'PE', 2026, 'encerrado', false, '2026-11-23', 'pmpe', 'edital_publicado', true)
on conflict (id) do nothing;
insert into public.cargos (id, concurso_id, cargo_id, nome, vagas, data_prova, visivel) values
  ('pcto-2026-oficial-investigador', 'pcto-2026', 'oficial-investigador', 'Oficial Investigador', 323, '2027-04-25', true),
  ('pmpe-2026-soldado', 'pmpe-2026', 'soldado', 'Soldado', 1250, '2027-02-21', true)
on conflict (id) do nothing;

-- Sem documento oficial, só órgão, cargo e status. PM AC e PC PA aparecem na testes (Hugo, 23/12: "Só os sem dúvida no status");
-- PC DF Custódia, Polícia Penal PB e PMERJ Soldado ficam ocultos até confirmação.
insert into public.concursos (id, orgao, orgao_curto, banca_id, uf, situacao, visivel, orgao_id, status, previa) values
  ('pmac-pre', 'Polícia Militar do Acre', 'PM AC', 'idecan', 'AC', 'previsto', false, 'pmac', 'banca_contratada', true),
  ('pppb-pre', 'Polícia Penal da Paraíba', 'Polícia Penal PB', 'nao-informada', 'PB', 'previsto', false, 'pppb', 'banca_contratada', false),
  ('pcdf-custodia-pre', 'Polícia Civil do Distrito Federal', 'PC DF', 'nao-informada', 'DF', 'previsto', false, 'pcdf', 'banca_contratada', false),
  ('pmerj-soldado-pre', 'Polícia Militar do Estado do Rio de Janeiro', 'PMERJ', 'nao-informada', 'RJ', 'previsto', false, 'pmerj', 'autorizado', false),
  ('pcpa-pre', 'Polícia Civil do Pará', 'PC PA', 'nao-informada', 'PA', 'previsto', false, 'pcpa', 'autorizado', true)
on conflict (id) do nothing;
insert into public.cargos (id, concurso_id, cargo_id, nome, visivel) values
  ('pmac-pre-soldado', 'pmac-pre', 'soldado', 'Soldado', true),
  ('pppb-pre-policial-penal', 'pppb-pre', 'policial-penal', 'Policial Penal', false),
  ('pcdf-custodia-pre-agente-de-custodia', 'pcdf-custodia-pre', 'agente-de-custodia', 'Agente de Custódia', false),
  ('pmerj-soldado-pre-soldado', 'pmerj-soldado-pre', 'soldado', 'Soldado', false),
  ('pcpa-pre-escrivao', 'pcpa-pre', 'escrivao', 'Escrivão', true)
on conflict (id) do nothing;

notify pgrst, 'reload schema';
