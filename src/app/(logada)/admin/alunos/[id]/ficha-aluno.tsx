import type { ReactNode } from "react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/shadcn/table";
import { BotaoLink, Cartao, Etiqueta } from "@/components/ui";
import { aprovado, placar, type QuestaoRegra, type Regra } from "@/lib/aprovacao";

/** Tudo o que admin_aluno (banco) devolve sobre um aluno. Datas em ISO. */
export type Dados = {
  perfil: {
    id: string;
    nome: string | null;
    email: string | null;
    whatsapp: string | null;
    aceita_avisos: boolean | null;
    papel: string;
    criado_em: string;
    cargo_alvo: string | null;
    cargo_alvo_nome: string | null;
    ultimo_login: string | null;
    email_confirmado_em: string | null;
    provedores: string[];
  };
  dias_uso: { dia: string; primeiro: string; ultimo: string }[];
  origem: {
    utm_source: string | null;
    utm_medium: string | null;
    utm_campaign: string | null;
    utm_content: string | null;
    utm_term: string | null;
    anuncio_google: boolean;
    anuncio_meta: boolean;
    pagina_entrada: string | null;
    referencia: string | null;
    primeira_visita: string | null;
  } | null;
  acessos: {
    simulado_id: string;
    titulo: string | null;
    cargo: string | null;
    fase: string | null;
    origem: string;
    criado_em: string;
  }[];
  tentativas: {
    id: string;
    simulado_id: string;
    titulo: string | null;
    cargo: string | null;
    iniciada_em: string;
    entregue_em: string | null;
    duracao_seg: number | null;
    acertos: number | null;
    erros: number | null;
    em_branco: number | null;
    nota: number | null;
    /** Acertos menos os erros que descontam (Certo ou Errado). */
    pontos?: number | null;
    corretas: string[];
    erradas?: string[];
  }[];
  simulados: Record<string, { regra: Regra | null; questoes: (QuestaoRegra & { formato?: string })[] }>;
  desempenho: { disciplina: string; questoes: number; acertos: number; tempo_medio_seg: number | null }[];
  pedidos: {
    id: string;
    tipo: string | null;
    titulo: string | null;
    cargo: string | null;
    fase: string | null;
    qtd_pacote: number;
    valor_centavos: number;
    status: string;
    criado_em: string;
    pix_expira_em: string | null;
    pago_em: string | null;
    mp_pagamento_id: string | null;
    meta_compra_em: string | null;
  }[];
  caderno: {
    itens: number;
    ativos: number;
    arquivados: number;
    com_regra: number;
    ultima_mudanca: string | null;
    revisoes: number;
    revisoes_certas: number;
    ultima_revisao: string | null;
  };
  avaliacoes: { titulo: string | null; cargo: string | null; estrelas: number; comentario: string | null; criado_em: string }[];
  erros_reportados: {
    questao_id: string;
    numero: number | null;
    titulo: string | null;
    cargo: string | null;
    tipo: string;
    descricao: string | null;
    resolvido: boolean;
    criado_em: string;
  }[];
  quero_mais: { cargo: string | null; fase: string; criado_em: string }[];
};

const FUSO = "America/Sao_Paulo";
const dataHora = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: FUSO });
const soData = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeZone: FUSO });
const soHora = new Intl.DateTimeFormat("pt-BR", { timeStyle: "short", timeZone: FUSO });
const reais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function quando(iso: string | null | undefined, vazio = "Não registrado") {
  return iso ? dataHora.format(new Date(iso)) : vazio;
}

/** "PM SP · Aluno-Soldado PM de 2ª Classe · Simulado 2": o título sozinho não diz de que concurso é. */
function nomeSimulado(titulo: string | null, cargo: string | null) {
  return [cargo, titulo].filter(Boolean).join(" · ") || "Simulado removido";
}

type Tentativa = Dados["tentativas"][number];
const totalQuestoes = (t: Tentativa) => (t.acertos ?? 0) + (t.erros ?? 0) + (t.em_branco ?? 0);

/**
 * "4 de 60 (7%)". A nota guardada é o percentual dos pontos sobre o total da prova. Em Certo ou Errado,
 * em que o erro desconta: "50 de 120 · 30 pontos (25%)".
 */
function resultado(t: Tentativa) {
  if (!t.entregue_em || t.acertos == null) return "—";
  const nota = `${Math.round(Number(t.nota ?? 0))}%`;
  if (t.pontos != null && Number(t.pontos) !== t.acertos)
    return `${t.acertos} de ${totalQuestoes(t)} · ${Number(t.pontos)} pontos (${nota})`;
  return `${t.acertos} de ${totalQuestoes(t)} (${nota})`;
}

/** "10 de 60" quando deixou questões em branco; "todas" quando respondeu tudo. */
function respondeu(t: Tentativa) {
  if (!t.entregue_em || t.acertos == null) return "—";
  const total = totalQuestoes(t);
  return t.em_branco ? `${total - t.em_branco} de ${total}` : "Todas";
}

function duracao(seg: number | null) {
  if (seg == null) return "—";
  const h = Math.floor(seg / 3600);
  const m = Math.floor((seg % 3600) / 60);
  return h ? `${h}h${String(m).padStart(2, "0")}` : `${m} min`;
}

const FASE: Record<string, string> = { "pre-edital": "pré-edital", "pos-edital": "pós-edital" };
const ORIGEM_ACESSO: Record<string, { rotulo: string; tom: "ok" | "accent" | "neutro" }> = {
  gratis: { rotulo: "Grátis", tom: "neutro" },
  compra: { rotulo: "Compra", tom: "ok" },
  cortesia: { rotulo: "Cortesia", tom: "accent" },
};
const STATUS_PEDIDO: Record<string, { rotulo: string; tom: "ok" | "warn" | "neutro" }> = {
  pago: { rotulo: "Pago", tom: "ok" },
  pendente: { rotulo: "Pendente", tom: "warn" },
  cancelado: { rotulo: "Cancelado", tom: "neutro" },
};

function Secao({ id, titulo, descricao, children }: { id: string; titulo: string; descricao?: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3" aria-labelledby={id}>
      <div className="flex flex-col gap-1">
        <h2 id={id} className="text-base font-semibold">
          {titulo}
        </h2>
        {descricao && <p className="max-w-[70ch] text-sm text-muted">{descricao}</p>}
      </div>
      {children}
    </section>
  );
}

function Vazio({ children }: { children: ReactNode }) {
  return <Cartao className="p-5 text-sm text-muted">{children}</Cartao>;
}

/** Lista de pares rótulo / valor, em duas colunas a partir do tablet. */
function Ficha({ itens }: { itens: [string, ReactNode][] }) {
  return (
    <Cartao className="p-5">
      <dl className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
        {itens.map(([rotulo, valor]) => (
          <div key={rotulo} className="flex min-w-0 flex-col gap-0.5">
            <dt className="text-xs text-muted">{rotulo}</dt>
            <dd className="text-sm break-words">{valor}</dd>
          </div>
        ))}
      </dl>
    </Cartao>
  );
}

function Numero({ titulo, valor, detalhe }: { titulo: string; valor: ReactNode; detalhe?: string }) {
  return (
    <Cartao className="flex flex-col gap-1.5 p-5">
      <span className="text-sm text-muted">{titulo}</span>
      <span className="text-2xl font-bold tabular-nums">{valor}</span>
      {detalhe && <span className="text-xs text-muted">{detalhe}</span>}
    </Cartao>
  );
}

/** Tabela com rolagem lateral no celular; cabeçalho e linhas como no resto do admin. */
function Tabela({ colunas, children }: { colunas: { nome: string; direita?: boolean }[]; children: ReactNode }) {
  return (
    <Cartao className="overflow-x-auto">
      <Table className="w-full text-left text-sm">
        <TableHeader className="border-b border-line text-muted">
          <TableRow>
            {colunas.map((c) => (
              <TableHead key={c.nome} className={`px-4 py-2 font-medium ${c.direita ? "text-right" : ""}`}>
                {c.nome}
              </TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>{children}</TableBody>
      </Table>
    </Cartao>
  );
}

const celula = "px-4 py-2 whitespace-nowrap";

function origemTexto(o: NonNullable<Dados["origem"]>) {
  if (o.anuncio_meta) return "Anúncio da Meta (Instagram/Facebook)";
  if (o.anuncio_google) return "Anúncio do Google";
  if (o.utm_source) return `Link marcado (${o.utm_source})`;
  if (o.referencia) return "Veio de outro site";
  return "Direto (digitou o endereço, favorito ou link sem marcação)";
}

/** Página do aluno no admin, só com os dados (a consulta fica em page.tsx). */
export function FichaAluno({ d }: { d: Dados }) {
  const p = d.perfil;

  const entregues = d.tentativas.filter((t) => t.entregue_em);
  const pagos = d.pedidos.filter((x) => x.status === "pago");
  const gasto = pagos.reduce((s, x) => s + x.valor_centavos, 0);
  const notas = entregues.map((t) => Number(t.nota ?? 0));
  const etiqueta = (t: Dados["tentativas"][number]) => {
    const sim = d.simulados[t.simulado_id];
    if (!t.entregue_em || !sim?.regra || !sim.questoes.length) return null;
    const corretas = new Set(t.corretas);
    const erradas = new Set(t.erradas ?? []);
    const questoes = sim.questoes.map((q) => ({ ...q, penaliza: q.formato === "certo_errado" }));
    return { ok: aprovado(sim.regra, questoes, corretas, erradas), ...placar(sim.regra, questoes, corretas, erradas) };
  };

  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1.5">
          <span className="text-xs font-medium tracking-[0.08em] text-muted uppercase">Administração · Aluno</span>
          <h1 className="text-[32px] leading-tight font-bold tracking-tight break-words">{p.nome || "Sem nome"}</h1>
          <p className="text-sm break-all text-muted">{p.email}</p>
        </div>
        <BotaoLink href="/admin#alunos" variante="secundario">
          Voltar aos alunos
        </BotaoLink>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Numero
          titulo="Dias de uso"
          valor={d.dias_uso.length}
          detalhe={`Último: ${d.dias_uso[0] ? soData.format(new Date(`${d.dias_uso[0].dia}T12:00:00-03:00`)) : "nenhum"}`}
        />
        <Numero
          titulo="Provas entregues"
          valor={entregues.length}
          detalhe={`${d.tentativas.length - entregues.length} ${d.tentativas.length - entregues.length === 1 ? "aberta" : "abertas"} sem entregar`}
        />
        <Numero titulo="Simulados liberados" valor={d.acessos.length} />
        <Numero
          titulo="Total pago"
          valor={reais(gasto)}
          detalhe={`${pagos.length} pedido${pagos.length === 1 ? "" : "s"} pago${pagos.length === 1 ? "" : "s"}`}
        />
      </div>

      <Secao id="perfil" titulo="Perfil e conta">
        <Ficha
          itens={[
            ["Nome", p.nome || "Não informado"],
            ["E-mail", p.email || "Não informado"],
            ["WhatsApp", p.whatsapp || "Não informado"],
            ["Aceita avisos", p.aceita_avisos == null ? "Não respondeu" : p.aceita_avisos ? "Sim" : "Não"],
            ["Concurso escolhido", p.cargo_alvo_nome || p.cargo_alvo || "Nenhum ainda"],
            ["Tipo de conta", p.papel === "admin" ? "Administrador" : "Aluno"],
            [
              "Entra com",
              p.provedores.length
                ? p.provedores.map((x) => (x === "google" ? "Google" : x === "email" ? "E-mail e senha" : x)).join(", ")
                : "Não registrado",
            ],
            ["Cadastro", quando(p.criado_em)],
            ["E-mail confirmado", quando(p.email_confirmado_em, "Ainda não")],
            ["Último login", quando(p.ultimo_login, "Nunca entrou")],
            ["Última atividade", d.dias_uso[0] ? quando(d.dias_uso[0].ultimo) : "Não registrada"],
          ]}
        />
      </Secao>

      <Secao
        id="origem"
        titulo="Como chegou ao site"
        descricao="Gravado no cadastro, a partir da primeira visita (até 90 dias antes). Contas anteriores a 26/12 não têm esse registro."
      >
        {d.origem ? (
          <Ficha
            itens={[
              ["Origem", origemTexto(d.origem)],
              ["Primeira visita", quando(d.origem.primeira_visita)],
              ["Página de entrada", d.origem.pagina_entrada || "Não registrada"],
              ["Site anterior", d.origem.referencia || "Nenhum"],
              ["Campanha", d.origem.utm_campaign || "Sem campanha"],
              ["Anúncio", d.origem.utm_content || "—"],
              ["Fonte e meio", [d.origem.utm_source, d.origem.utm_medium].filter(Boolean).join(" / ") || "—"],
              ["Termo", d.origem.utm_term || "—"],
            ]}
          />
        ) : (
          <Vazio>
            Sem registro de origem para esta conta (cadastro anterior a 26/12 ou feito sem a primeira visita gravada).
          </Vazio>
        )}
      </Secao>

      <Secao
        id="dias"
        titulo="Dias de uso"
        descricao="Um dia conta quando ele abre o site logado; o horário é gravado no máximo a cada 15 minutos. O registro começou em 28/12."
      >
        {d.dias_uso.length ? (
          <Tabela colunas={[{ nome: "Dia" }, { nome: "Primeiro acesso" }, { nome: "Último acesso" }]}>
            {d.dias_uso.map((x) => (
              <TableRow key={x.dia} className="border-b border-line last:border-0">
                <TableCell className={`${celula} tabular-nums`}>{soData.format(new Date(`${x.dia}T12:00:00-03:00`))}</TableCell>
                <TableCell className={`${celula} tabular-nums`}>{soHora.format(new Date(x.primeiro))}</TableCell>
                <TableCell className={`${celula} tabular-nums`}>{soHora.format(new Date(x.ultimo))}</TableCell>
              </TableRow>
            ))}
          </Tabela>
        ) : (
          <Vazio>Nenhum dia registrado desde 28/12.</Vazio>
        )}
      </Secao>

      <Secao id="simulados" titulo="Simulados liberados">
        {d.acessos.length ? (
          <Tabela colunas={[{ nome: "Simulado" }, { nome: "Fase" }, { nome: "Como conseguiu" }, { nome: "Liberado em" }]}>
            {d.acessos.map((a) => {
              const o = ORIGEM_ACESSO[a.origem] ?? { rotulo: a.origem, tom: "neutro" as const };
              return (
                <TableRow key={a.simulado_id} className="border-b border-line last:border-0">
                  <TableCell className={celula}>{nomeSimulado(a.titulo, a.cargo)}</TableCell>
                  <TableCell className={celula}>{a.fase ? (FASE[a.fase] ?? a.fase) : "—"}</TableCell>
                  <TableCell className={celula}>
                    <Etiqueta tom={o.tom}>{o.rotulo}</Etiqueta>
                  </TableCell>
                  <TableCell className={`${celula} tabular-nums`}>{quando(a.criado_em)}</TableCell>
                </TableRow>
              );
            })}
          </Tabela>
        ) : (
          <Vazio>Nenhum simulado liberado ainda.</Vazio>
        )}
      </Secao>

      <Secao
        id="tentativas"
        titulo="Tentativas"
        descricao={`Todas as provas abertas, entregues ou não. Sair pelo botão apaga a tentativa, então essas não aparecem.${notas.length ? ` Acerto médio das entregues: ${Math.round(notas.reduce((a, b) => a + b, 0) / notas.length)}%.` : ""}`}
      >
        {d.tentativas.length ? (
          <Tabela
            colunas={[
              { nome: "Simulado" },
              { nome: "Início" },
              { nome: "Entrega" },
              { nome: "Duração", direita: true },
              { nome: "Acertos" },
              { nome: "Respondeu" },
              { nome: "Erros", direita: true },
              { nome: "Mínimo do edital" },
            ]}
          >
            {d.tentativas.map((t) => {
              const e = etiqueta(t);
              return (
                <TableRow key={t.id} className="border-b border-line last:border-0">
                  <TableCell className={celula}>{nomeSimulado(t.titulo, t.cargo)}</TableCell>
                  <TableCell className={`${celula} tabular-nums`}>{quando(t.iniciada_em)}</TableCell>
                  <TableCell className={`${celula} tabular-nums`}>
                    {t.entregue_em ? quando(t.entregue_em) : <Etiqueta tom="warn">Não entregou</Etiqueta>}
                  </TableCell>
                  <TableCell className={`${celula} text-right tabular-nums`}>{duracao(t.duracao_seg)}</TableCell>
                  <TableCell className={`${celula} font-medium tabular-nums`}>{resultado(t)}</TableCell>
                  <TableCell className={`${celula} tabular-nums`}>{respondeu(t)}</TableCell>
                  <TableCell className={`${celula} text-right tabular-nums`}>{t.erros ?? "—"}</TableCell>
                  <TableCell className={celula}>
                    {e ? (
                      <span className="inline-flex items-center gap-2">
                        <Etiqueta tom={e.ok ? "ok" : "warn"}>{e.ok ? "Passou" : "Abaixo"}</Etiqueta>
                        <span className="text-xs text-muted tabular-nums">
                          {e.pontos} de {e.max}, mínimo {e.minimo}
                        </span>
                      </span>
                    ) : (
                      <span className="text-muted">{t.entregue_em ? "Cargo sem regra" : "—"}</span>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </Tabela>
        ) : (
          <Vazio>Nenhuma prova começada (ou só provas que ele saiu pelo botão, que são apagadas).</Vazio>
        )}
      </Secao>

      <Secao id="desempenho" titulo="Desempenho por matéria" descricao="Soma de todas as provas entregues.">
        {d.desempenho.length ? (
          <Tabela
            colunas={[
              { nome: "Matéria" },
              { nome: "Questões", direita: true },
              { nome: "Acertos", direita: true },
              { nome: "% de acertos", direita: true },
              { nome: "Tempo médio", direita: true },
            ]}
          >
            {d.desempenho.map((x) => (
              <TableRow key={x.disciplina} className="border-b border-line last:border-0">
                <TableCell className={celula}>{x.disciplina}</TableCell>
                <TableCell className={`${celula} text-right tabular-nums`}>{x.questoes}</TableCell>
                <TableCell className={`${celula} text-right tabular-nums`}>{x.acertos}</TableCell>
                <TableCell className={`${celula} text-right tabular-nums`}>
                  {Math.round((100 * x.acertos) / Math.max(1, x.questoes))}%
                </TableCell>
                <TableCell className={`${celula} text-right tabular-nums`}>
                  {x.tempo_medio_seg == null ? "—" : `${Math.round(Number(x.tempo_medio_seg))} s`}
                </TableCell>
              </TableRow>
            ))}
          </Tabela>
        ) : (
          <Vazio>Sem prova entregue, então ainda não há desempenho.</Vazio>
        )}
      </Secao>

      <Secao
        id="pedidos"
        titulo="Pedidos (Pix)"
        descricao="Todos os Pix gerados, pagos, pendentes ou cancelados. “Meta” mostra quando a compra foi avisada à Meta pelo servidor."
      >
        {d.pedidos.length ? (
          <Tabela
            colunas={[
              { nome: "Item" },
              { nome: "Valor", direita: true },
              { nome: "Situação" },
              { nome: "Gerado em" },
              { nome: "Vence em" },
              { nome: "Pago em" },
              { nome: "Meta" },
              { nome: "Pagamento no Mercado Pago" },
            ]}
          >
            {d.pedidos.map((x) => {
              const s = STATUS_PEDIDO[x.status] ?? { rotulo: x.status, tom: "neutro" as const };
              const item =
                x.tipo === "pacote"
                  ? `Pacote ${x.fase ? (FASE[x.fase] ?? x.fase) : ""} (${x.qtd_pacote} simulados)${x.cargo ? ` · ${x.cargo}` : ""}`
                  : nomeSimulado(x.titulo, x.cargo);
              return (
                <TableRow key={x.id} className="border-b border-line last:border-0">
                  <TableCell className={celula}>{item}</TableCell>
                  <TableCell className={`${celula} text-right tabular-nums`}>{reais(x.valor_centavos)}</TableCell>
                  <TableCell className={celula}>
                    <Etiqueta tom={s.tom}>{s.rotulo}</Etiqueta>
                  </TableCell>
                  <TableCell className={`${celula} tabular-nums`}>{quando(x.criado_em)}</TableCell>
                  <TableCell className={`${celula} tabular-nums`}>{quando(x.pix_expira_em, "—")}</TableCell>
                  <TableCell className={`${celula} tabular-nums`}>{quando(x.pago_em, "—")}</TableCell>
                  <TableCell className={`${celula} tabular-nums`}>
                    {x.status === "pago" ? quando(x.meta_compra_em, "Não avisada") : "—"}
                  </TableCell>
                  <TableCell className={`${celula} tabular-nums text-muted`}>{x.mp_pagamento_id ?? "—"}</TableCell>
                </TableRow>
              );
            })}
          </Tabela>
        ) : (
          <Vazio>Nenhum Pix gerado.</Vazio>
        )}
      </Secao>

      <Secao id="caderno" titulo="Caderno de erros">
        {d.caderno.itens ? (
          <Ficha
            itens={[
              ["Questões no caderno", `${d.caderno.itens} (${d.caderno.ativos} em revisão, ${d.caderno.arquivados} arquivadas)`],
              ["Com regra escrita por ele", String(d.caderno.com_regra)],
              ["Revisões feitas", d.caderno.revisoes ? `${d.caderno.revisoes} (${d.caderno.revisoes_certas} certas)` : "Nenhuma"],
              ["Última revisão", quando(d.caderno.ultima_revisao, "Nenhuma")],
              ["Última mudança no caderno", quando(d.caderno.ultima_mudanca)],
            ]}
          />
        ) : (
          <Vazio>Não usou o caderno de erros.</Vazio>
        )}
      </Secao>

      <Secao id="avaliacoes" titulo="Avaliações dos simulados">
        {d.avaliacoes.length ? (
          <Tabela colunas={[{ nome: "Simulado" }, { nome: "Estrelas", direita: true }, { nome: "Comentário" }, { nome: "Em" }]}>
            {d.avaliacoes.map((x, i) => (
              <TableRow key={i} className="border-b border-line last:border-0">
                <TableCell className={celula}>{nomeSimulado(x.titulo, x.cargo)}</TableCell>
                <TableCell className={`${celula} text-right tabular-nums`}>{x.estrelas}</TableCell>
                <TableCell className="min-w-[240px] px-4 py-2">
                  {x.comentario || <span className="text-muted">Sem comentário</span>}
                </TableCell>
                <TableCell className={`${celula} tabular-nums`}>{quando(x.criado_em)}</TableCell>
              </TableRow>
            ))}
          </Tabela>
        ) : (
          <Vazio>Não avaliou nenhum simulado.</Vazio>
        )}
      </Secao>

      <Secao id="erros" titulo="Erros reportados">
        {d.erros_reportados.length ? (
          <Tabela colunas={[{ nome: "Questão" }, { nome: "Tipo" }, { nome: "Descrição" }, { nome: "Situação" }, { nome: "Em" }]}>
            {d.erros_reportados.map((x, i) => (
              <TableRow key={i} className="border-b border-line last:border-0">
                <TableCell className={celula}>
                  {nomeSimulado(x.titulo, x.cargo)}
                  {x.numero != null && ` · Q${String(x.numero).padStart(2, "0")}`}
                </TableCell>
                <TableCell className={celula}>{x.tipo}</TableCell>
                <TableCell className="min-w-[240px] px-4 py-2">
                  {x.descricao || <span className="text-muted">Sem descrição</span>}
                </TableCell>
                <TableCell className={celula}>
                  <Etiqueta tom={x.resolvido ? "ok" : "warn"}>{x.resolvido ? "Resolvido" : "Aberto"}</Etiqueta>
                </TableCell>
                <TableCell className={`${celula} tabular-nums`}>{quando(x.criado_em)}</TableCell>
              </TableRow>
            ))}
          </Tabela>
        ) : (
          <Vazio>Não reportou erro em questão.</Vazio>
        )}
      </Secao>

      <Secao id="mais" titulo="Pedidos de mais simulados">
        {d.quero_mais.length ? (
          <Tabela colunas={[{ nome: "Cargo" }, { nome: "Fase" }, { nome: "Em" }]}>
            {d.quero_mais.map((x, i) => (
              <TableRow key={i} className="border-b border-line last:border-0">
                <TableCell className={celula}>{x.cargo ?? "—"}</TableCell>
                <TableCell className={celula}>{FASE[x.fase] ?? x.fase}</TableCell>
                <TableCell className={`${celula} tabular-nums`}>{quando(x.criado_em)}</TableCell>
              </TableRow>
            ))}
          </Tabela>
        ) : (
          <Vazio>Não pediu mais simulados.</Vazio>
        )}
      </Secao>

      <Cartao className="p-5 text-sm text-muted">
        <p className="max-w-[70ch]">
          O que o site não registra: as páginas que ele abriu (só o dia e o horário de uso), cada login antigo (só o último) e as
          provas que ele saiu pelo botão. Por privacidade, esta página não mostra o código do Pix, o IP e o navegador da compra
          nem os identificadores dos anúncios.
        </p>
      </Cartao>
    </>
  );
}
