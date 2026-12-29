-- Etiqueta e aviso próprios do concurso (Hugo, 29/12/2026).
-- Exceção à regra dos três status: concurso ainda não autorizado, com simulados feitos sobre o último edital
-- (PF: "Base: edital 2025"; PRF: "Base: edital 2021"). Quando etiqueta está preenchida, ela substitui o status
-- na etiqueta do site; aviso é a frase mostrada na página do concurso. Os dois mudam direto no banco, sem deploy.
alter table public.concursos
  add column if not exists etiqueta text,
  add column if not exists aviso text;

comment on column public.concursos.etiqueta is 'Texto da etiqueta no lugar do status (ex.: Base: edital 2025). Nulo = etiqueta do status.';
comment on column public.concursos.aviso is 'Frase na página do concurso (ex.: Novo concurso ainda não autorizado).';
