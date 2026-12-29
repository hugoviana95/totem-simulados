"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Archive, ArchiveRestore, ChevronDown, ListFilter, PencilLine, RotateCcw } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/shadcn/badge";
import { Button } from "@/components/shadcn/button";
import { Label } from "@/components/shadcn/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/shadcn/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/shadcn/sheet";
import { Textarea } from "@/components/shadcn/textarea";
import { Toaster } from "@/components/shadcn/sonner";
import { ToggleGroup, ToggleGroupItem } from "@/components/shadcn/toggle-group";
import { Botao, Cartao } from "@/components/ui";
import { arquivarQuestao, buscarCorrecao, buscarQuestao, responderRevisao, salvarAnotacao, type QuestaoCaderno, type RespostaRevisao } from "./acoes";

export type Diagnostico = "conteudo" | "atencao" | "pegadinha" | "cansaco";

export type ItemCaderno = {
  questaoId: string;
  simuladoId: string;
  simulado: string;
  errouEm: string;
  vezes: number;
  disciplina: string;
  subtopico: string;
  assunto: string;
  gancho: string;
  regra: string;
  diagnostico: Diagnostico | null;
  etapa: number;
  proximaRevisao: string;
  arquivada: boolean;
  atualizada: boolean;
};

const DIAGNOSTICOS: { id: Diagnostico; nome: string; acao: string }[] = [
  { id: "conteudo", nome: "Falta de conteúdo", acao: "Voltar ao resumo ou à teoria do tópico." },
  { id: "atencao", nome: "Falta de atenção", acao: "Treinar leitura ativa e grifar os comandos." },
  { id: "pegadinha", nome: "Pegadinha de banca", acao: "Mapear padrões de provas anteriores." },
  { id: "cansaco", nome: "Cansaço", acao: "Ajustar o ritmo em simulados cronometrados." },
];
const nomeDiag = (d: Diagnostico | null) => DIAGNOSTICOS.find((x) => x.id === d)?.nome ?? "";
const ETAPAS = ["24h", "7 dias", "30 dias"];
type Aba = "hoje" | "proximas" | "arquivadas";
const TODOS = "todos";
/** Barra de rolagem fina, sem fundo, dentro do bloco. */
const ROLAGEM = "overflow-y-auto overscroll-contain [scrollbar-width:thin] [scrollbar-color:var(--line)_transparent]";
/** Janela de baixo no celular; no computador, centralizada com margem em cima e embaixo. */
const JANELA = "flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:inset-x-0 sm:bottom-6 sm:mx-auto sm:max-h-[calc(100dvh-3rem)] sm:max-w-2xl sm:rounded-xl sm:border";
const ABA = "px-3 data-[state=on]:bg-fg data-[state=on]:text-bg data-[state=on]:hover:bg-fg data-[state=on]:hover:text-bg";
/** Botão principal da tela, preenchido (um por tela). */
const PRINCIPAL = "!border-fg !bg-fg font-semibold !text-bg hover:!bg-fg/90";

/** "AAAA-MM-DD" → "DD/MM/AAAA". */
const dataBR = (iso: string) => iso.slice(0, 10).split("-").reverse().join("/");
/** Data (dia de São Paulo) de um instante ISO. */
const diaSP = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(iso));

export function Caderno({ itensIniciais, hoje }: { itensIniciais: ItemCaderno[]; hoje: string }) {
  const router = useRouter();
  const [itens, setItens] = useState(itensIniciais);
  const [aba, setAba] = useState<Aba>("hoje");
  const [materia, setMateria] = useState(TODOS);
  const [subtopico, setSubtopico] = useState(TODOS);
  const [diag, setDiag] = useState(TODOS);
  const [simulado, setSimulado] = useState(TODOS);
  const [revisao, setRevisao] = useState<string[] | null>(null);
  const [anotando, setAnotando] = useState<ItemCaderno | null>(null);

  const ativos = itens.filter((i) => !i.arquivada && !i.atualizada);
  const deHoje = ativos.filter((i) => i.proximaRevisao <= hoje);
  const atrasadas = deHoje.filter((i) => i.proximaRevisao < hoje).length;
  const arquivadas = itens.filter((i) => i.arquivada);
  const proxima = ativos.filter((i) => i.proximaRevisao > hoje).map((i) => i.proximaRevisao).sort()[0];

  const contagem = DIAGNOSTICOS.map((d) => ({ ...d, total: ativos.filter((i) => i.diagnostico === d.id).length }));
  const maisComum = [...contagem].sort((a, b) => b.total - a.total)[0];

  const materias = useMemo(() => [...new Set(itens.map((i) => i.disciplina).filter(Boolean))].sort(), [itens]);
  // Subtópicos (ex.: História de Pernambuco) só aparecem depois de escolher a matéria.
  const subtopicos = useMemo(
    () => (materia === TODOS ? [] : [...new Set(itens.filter((i) => i.disciplina === materia).map((i) => i.subtopico).filter(Boolean))].sort()),
    [itens, materia],
  );
  const simulados = useMemo(() => [...new Set(itens.map((i) => i.simulado))].sort(), [itens]);

  const daAba =
    aba === "hoje"
      ? itens.filter((i) => !i.arquivada && (i.atualizada || i.proximaRevisao <= hoje))
      : aba === "proximas"
        ? ativos.filter((i) => i.proximaRevisao > hoje).sort((a, b) => a.proximaRevisao.localeCompare(b.proximaRevisao))
        : arquivadas;
  const lista = daAba.filter(
    (i) => (materia === TODOS || i.disciplina === materia) &&
      (subtopico === TODOS || i.subtopico === subtopico) &&
      (diag === TODOS || i.diagnostico === diag) && (simulado === TODOS || i.simulado === simulado),
  );
  const filtros = [materia, subtopico, diag, simulado].filter((f) => f !== TODOS).length;

  const atualizar = (id: string, mudanca: Partial<ItemCaderno>) => setItens((l) => l.map((i) => (i.questaoId === id ? { ...i, ...mudanca } : i)));

  if (itens.length === 0)
    return (
      <>
        <h1 className="text-[32px] font-bold tracking-tight">Caderno de erros</h1>
        <Cartao className="flex flex-col items-start gap-3 p-6">
          <p className="text-base">Seus erros aparecem aqui depois do primeiro simulado.</p>
          <p className="text-sm text-muted">Cada questão errada vira um item para você anotar a regra certa e revisar em 24 horas, 7 dias e 30 dias.</p>
          <Button asChild variant="outline" size="sm">
            <Link href="/painel/simulados">Ver meus simulados</Link>
          </Button>
        </Cartao>
      </>
    );

  if (revisao)
    return (
      <Revisao
        fila={revisao.map((id) => itens.find((i) => i.questaoId === id)!).filter(Boolean)}
        aoMudar={atualizar}
        aoSair={() => {
          setRevisao(null);
          router.refresh();
        }}
      />
    );

  const filtrosCampos = (
    <>
      <FiltroSelect
        rotulo="Matéria"
        valor={materia}
        aoMudar={(m) => {
          setMateria(m);
          setSubtopico(TODOS);
        }}
        opcoes={materias.map((m) => [m, m])}
      />
      {subtopicos.length > 0 && <FiltroSelect rotulo="Subtópico" valor={subtopico} aoMudar={setSubtopico} opcoes={subtopicos.map((m) => [m, m])} />}
      <FiltroSelect rotulo="Diagnóstico" valor={diag} aoMudar={setDiag} opcoes={DIAGNOSTICOS.map((d) => [d.id, d.nome])} />
      <FiltroSelect rotulo="Simulado" valor={simulado} aoMudar={setSimulado} opcoes={simulados.map((s) => [s, s])} />
    </>
  );

  return (
    <>
      <Toaster position="top-center" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-[32px] font-bold tracking-tight">Caderno de erros</h1>
          <p className="text-sm text-muted tabular-nums">
            {deHoje.length} para hoje{atrasadas ? `, ${atrasadas} ${atrasadas === 1 ? "atrasada" : "atrasadas"}` : ""} · {ativos.length} no ciclo ·{" "}
            {arquivadas.length} {arquivadas.length === 1 ? "arquivada" : "arquivadas"}
          </p>
        </div>
        {deHoje.length > 0 && (
          <Botao className={PRINCIPAL} onClick={() => setRevisao(deHoje.map((i) => i.questaoId))}>Revisar as de hoje ({deHoje.length})</Botao>
        )}
      </div>

      {maisComum.total > 0 && (
        <Cartao className="flex flex-col gap-3 p-5">
          <span className="text-sm text-muted">Por que você erra</span>
          <div className="flex flex-wrap gap-2">
            {contagem.filter((d) => d.total > 0).map((d) => (
              <Button
                key={d.id}
                variant="outline"
                size="sm"
                aria-pressed={diag === d.id}
                className={diag === d.id ? "!border-grafico !bg-grafico/15 text-fg" : ""}
                onClick={() => setDiag(diag === d.id ? TODOS : d.id)}
              >
                {d.nome} <span className="font-semibold tabular-nums">{d.total}</span>
              </Button>
            ))}
          </div>
          <p className="text-sm">
            <span className="font-semibold">Mais comum: {maisComum.nome.toLowerCase()}.</span> <span className="text-muted">{maisComum.acao}</span>
          </p>
        </Cartao>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <ToggleGroup type="single" variant="outline" value={aba} onValueChange={(v) => v && setAba(v as Aba)} aria-label="Lista">
          <ToggleGroupItem value="hoje" className={ABA}>Hoje</ToggleGroupItem>
          <ToggleGroupItem value="proximas" className={ABA}>Próximas</ToggleGroupItem>
          <ToggleGroupItem value="arquivadas" className={ABA}>Arquivadas</ToggleGroupItem>
        </ToggleGroup>
        <div className="hidden flex-wrap gap-2 md:flex">{filtrosCampos}</div>
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" size="sm" className="h-9 md:hidden" aria-label="Filtros">
              <ListFilter aria-hidden="true" />
              {filtros ? <span className="tabular-nums">{filtros}</span> : null}
            </Button>
          </SheetTrigger>
          <SheetContent side="bottom" className={`${JANELA} gap-4 p-5`}>
            <SheetHeader className="p-0">
              <SheetTitle>Filtros</SheetTitle>
            </SheetHeader>
            <div className="flex flex-col gap-3">{filtrosCampos}</div>
          </SheetContent>
        </Sheet>
      </div>

      {lista.length === 0 ? (
        <Cartao className="p-6 text-sm text-muted">
          {aba === "hoje" ? (
            <span className="flex flex-col items-start gap-3">
              <span>
                Nenhuma revisão para hoje.{proxima ? ` A próxima é em ${dataBR(proxima)}.` : ""} A questão errada entra na revisão no dia seguinte à
                entrega do simulado. Até lá, você já pode anotar ou refazer em Próximas.
              </span>
              {ativos.some((i) => i.proximaRevisao > hoje) && (
                <Button variant="outline" size="sm" onClick={() => setAba("proximas")}>
                  Ver próximas
                </Button>
              )}
            </span>
          )
            : aba === "proximas"
              ? "Nenhuma revisão marcada para os próximos dias."
              : "Nenhuma questão arquivada. Elas vêm para cá quando você acerta a revisão de 30 dias ou arquiva por conta própria."}
          {filtros > 0 && " Confira os filtros."}
        </Cartao>
      ) : (
        <ul className="flex flex-col gap-3">
          {lista.map((i) => (
            <Item
              key={i.questaoId}
              item={i}
              hoje={hoje}
              aoAnotar={() => setAnotando(i)}
              aoRefazer={() => setRevisao([i.questaoId])}
              aoMudar={atualizar}
            />
          ))}
        </ul>
      )}

      <Sheet open={anotando != null} onOpenChange={(a) => !a && setAnotando(null)}>
        <SheetContent side="bottom" className={JANELA}>
          <SheetHeader className="shrink-0 border-b border-line px-5 py-4">
            <SheetTitle>Anote no caderno</SheetTitle>
          </SheetHeader>
          {anotando && (
            <Anotacao
              fixo
              antes={<ContextoAnotacao questaoId={anotando.questaoId} />}
              item={anotando}
              rotuloSalvar="Salvar"
              aoSalvar={(regra, diagnostico) => {
                atualizar(anotando.questaoId, { regra, diagnostico });
                setAnotando(null);
              }}
              aoPular={() => setAnotando(null)}
              rotuloPular="Cancelar"
            />
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}

/** Questão e correção acima da anotação feita pela lista (o aluno precisa de onde tirar a regra). */
function ContextoAnotacao({ questaoId }: { questaoId: string }) {
  const [dados, setDados] = useState<{ q: QuestaoCaderno; c: { gabarito: string; comentario: string | null } } | null>(null);
  const [erro, setErro] = useState("");
  useEffect(() => {
    let vivo = true;
    Promise.all([buscarQuestao(questaoId), buscarCorrecao(questaoId)])
      .then(([q, c]) => vivo && setDados({ q, c }))
      .catch((e: Error) => vivo && setErro(e.message));
    return () => {
      vivo = false;
    };
  }, [questaoId]);
  if (erro) return <p role="alert" className="text-sm text-warn">{erro}</p>;
  if (!dados)
    return (
      <div className="flex flex-col gap-2" aria-busy="true">
        <div className="h-16 animate-pulse rounded-lg bg-line" />
        <div className="h-10 animate-pulse rounded-lg bg-line" />
      </div>
    );
  const { q, c } = dados;
  return (
    <details className="rounded-lg border border-line" open>
      <summary className="cursor-pointer px-4 py-3 text-sm font-medium">Questão e correção</summary>
      <div className="flex flex-col gap-3 px-4 pb-4">
        {q.texto && <p className="line-clamp-4 text-sm whitespace-pre-line text-muted">{q.texto.conteudo}</p>}
        <p className="text-sm whitespace-pre-line">{q.enunciado}</p>
        <ul className="flex flex-col gap-1 text-sm">
          {q.alternativas.map((a) => (
            <li key={a.letra} className={a.letra === c.gabarito ? "font-semibold text-ok" : "text-muted"}>
              {a.letra}) {a.texto}
            </li>
          ))}
        </ul>
        <p className="text-sm">
          <span className="font-semibold">A certa é a {c.gabarito}.</span> {c.comentario && <span className="whitespace-pre-line">{c.comentario}</span>}
        </p>
      </div>
    </details>
  );
}

function FiltroSelect({ rotulo, valor, aoMudar, opcoes }: { rotulo: string; valor: string; aoMudar: (v: string) => void; opcoes: [string, string][] }) {
  return (
    <Select value={valor} onValueChange={aoMudar}>
      <SelectTrigger className="w-full min-w-36 border-botao-borda bg-botao md:w-auto" aria-label={rotulo}>
        <SelectValue placeholder={rotulo} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={TODOS}>{rotulo}: todos</SelectItem>
        {opcoes.map(([v, r]) => (
          <SelectItem key={v} value={v}>
            {r}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function Origem({ item }: { item: ItemCaderno }) {
  return (
    <p className="text-sm text-muted tabular-nums">
      {[dataBR(diaSP(item.errouEm)), item.simulado, item.disciplina, item.subtopico, item.assunto].filter(Boolean).join(" · ")}
      {item.vezes > 1 && ` · errou ${item.vezes} vezes`}
    </p>
  );
}

function Item({
  item,
  hoje,
  aoAnotar,
  aoRefazer,
  aoMudar,
}: {
  item: ItemCaderno;
  hoje: string;
  aoAnotar: () => void;
  aoRefazer: () => void;
  aoMudar: (id: string, m: Partial<ItemCaderno>) => void;
}) {
  const [verRegra, setVerRegra] = useState(item.arquivada);
  const [pendente, iniciar] = useTransition();
  const anotada = Boolean(item.regra || item.diagnostico);

  const arquivar = (arquivar: boolean, reiniciar = false) =>
    iniciar(async () => {
      try {
        await arquivarQuestao(item.questaoId, arquivar, reiniciar);
        const antes = { arquivada: item.arquivada, etapa: item.etapa, proximaRevisao: item.proximaRevisao };
        if (arquivar) {
          aoMudar(item.questaoId, { arquivada: true });
          toast("Questão arquivada", {
            description: item.gancho,
            action: {
              label: "Desfazer",
              onClick: () =>
                arquivarQuestao(item.questaoId, false)
                  .then(() => aoMudar(item.questaoId, antes))
                  .catch((e: Error) => toast.error(e.message)),
            },
          });
        } else {
          const amanha = new Date(`${hoje}T12:00:00Z`);
          amanha.setUTCDate(amanha.getUTCDate() + 1);
          aoMudar(item.questaoId, { arquivada: false, etapa: 0, proximaRevisao: amanha.toISOString().slice(0, 10) });
          toast("Questão de volta ao ciclo", { description: "A próxima revisão é amanhã." });
        }
      } catch (e) {
        toast.error((e as Error).message);
      }
    });

  const etiqueta = item.arquivada ? null : item.atualizada ? (
    <Badge variant="outline" className="border-line text-muted">Questão atualizada</Badge>
  ) : item.proximaRevisao < hoje ? (
    <Badge className="border-transparent bg-warn-soft text-warn">Atrasada · etapa {ETAPAS[item.etapa]}</Badge>
  ) : item.proximaRevisao === hoje ? (
    <Badge className="border-transparent bg-grafico/15 text-grafico-texto">Hoje · etapa {ETAPAS[item.etapa]}</Badge>
  ) : (
    <Badge variant="outline" className="border-line text-muted tabular-nums">{dataBR(item.proximaRevisao)} · etapa {ETAPAS[item.etapa]}</Badge>
  );

  return (
    <li>
      <Cartao className="flex flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <Origem item={item} />
          </div>
          {etiqueta && <div className="shrink-0 [&>*]:whitespace-nowrap">{etiqueta}</div>}
        </div>
        <h2 className="text-base font-semibold">{item.gancho || "Questão sem tópico"}</h2>

        {item.atualizada && (
          <p className="text-sm text-muted">A questão foi atualizada depois da sua resposta. Refaça para ver a versão nova; este erro não conta.</p>
        )}

        {!item.atualizada &&
          (item.regra ? (
            item.arquivada || verRegra ? (
              <p className="max-w-[70ch] rounded-lg border border-line px-4 py-3 text-sm whitespace-pre-line">{item.regra}</p>
            ) : (
              <button
                type="button"
                onClick={() => setVerRegra(true)}
                className="flex w-full items-center gap-2 rounded-lg border border-dashed border-line px-4 py-3 text-left text-sm hover:bg-line"
              >
                <span className="font-medium text-grafico-texto">Ver regra</span>
                <ChevronDown className="size-4 text-grafico-texto" aria-hidden="true" />
                <span className="text-muted">(tente lembrar antes)</span>
              </button>
            )
          ) : !anotada ? (
            <p className="text-sm text-muted">Falta anotar a regra e o diagnóstico.</p>
          ) : null)}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>{item.diagnostico && <Badge variant="outline" className="border-line">{nomeDiag(item.diagnostico)}</Badge>}</div>
          <div className="flex flex-wrap gap-2">
            {item.arquivada ? (
              <Botao variante="secundario" tamanho="sm" carregando={pendente} onClick={() => arquivar(false, true)} icone={<ArchiveRestore aria-hidden="true" />} aria-label="Trazer de volta">
                Trazer de volta
              </Botao>
            ) : (
              <>
                {!anotada && !item.atualizada && (
                  <Botao variante="secundario" tamanho="sm" onClick={aoAnotar} icone={<PencilLine aria-hidden="true" />} aria-label="Anotar">
                    Anotar
                  </Botao>
                )}
                <Botao
                  variante="secundario"
                  tamanho="sm"
                  className="text-muted"
                  carregando={pendente}
                  onClick={() => arquivar(true)}
                  icone={<Archive aria-hidden="true" />}
                  aria-label="Arquivar questão"
                >
                  Arquivar
                </Botao>
              </>
            )}
            <Botao variante="secundario" tamanho="sm" onClick={aoRefazer} icone={<RotateCcw aria-hidden="true" />} aria-label="Refazer">
              Refazer
            </Botao>
          </div>
        </div>
      </Cartao>
    </li>
  );
}

function Anotacao({
  item,
  fixo = false,
  antes,
  rotuloSalvar,
  rotuloPular,
  aoSalvar,
  aoPular,
}: {
  item: ItemCaderno;
  /** Na janela: só o miolo rola e os botões ficam fixos embaixo. */
  fixo?: boolean;
  antes?: React.ReactNode;
  rotuloSalvar: string;
  rotuloPular: string;
  aoSalvar: (regra: string, diagnostico: Diagnostico | null) => void;
  aoPular: () => void;
}) {
  const [regra, setRegra] = useState(item.regra);
  const [diagnostico, setDiagnostico] = useState<Diagnostico | null>(item.diagnostico);
  const [erro, setErro] = useState("");
  const [salvando, iniciar] = useTransition();
  const salvar = () =>
    iniciar(async () => {
      setErro("");
      try {
        await salvarAnotacao(item.questaoId, regra, diagnostico);
        aoSalvar(regra.trim(), diagnostico);
      } catch (e) {
        setErro((e as Error).message);
      }
    });
  const idRegra = `regra-${item.questaoId}`;

  const campos = (
    <>
      {antes}
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">Gancho</span>
        <p className="rounded-lg border border-line bg-bg px-3 py-2 text-sm">{item.gancho}</p>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={idRegra}>Regra certa, com suas palavras</Label>
        <Textarea id={idRegra} value={regra} onChange={(e) => setRegra(e.target.value)} maxLength={2000} rows={3} aria-describedby={`${idRegra}-dica`} />
        <span id={`${idRegra}-dica`} className="text-xs text-muted">Diga o que é, não só o que não é.</span>
      </div>
      <fieldset className="flex flex-col gap-1.5">
        <legend className="mb-1.5 text-sm font-medium">Por que você errou?</legend>
        <div className="grid grid-cols-2 gap-2">
          {DIAGNOSTICOS.map((d) => (
            <button
              key={d.id}
              type="button"
              aria-pressed={diagnostico === d.id}
              onClick={() => setDiagnostico(diagnostico === d.id ? null : d.id)}
              className={`flex flex-col gap-0.5 rounded-lg border px-4 py-3 text-left hover:bg-line focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                diagnostico === d.id ? "border-2 border-fg bg-line px-[15px] py-[11px]" : "border-line bg-surface"
              }`}
            >
              <span className="text-sm font-semibold">{d.nome}</span>
              <span className="text-xs text-muted">{d.acao}</span>
            </button>
          ))}
        </div>
      </fieldset>
      {erro && (
        <p role="alert" className="text-sm text-warn">
          {erro}
        </p>
      )}
    </>
  );
  const botoes = (
      <div className={`flex flex-wrap gap-2 ${fixo ? "shrink-0 border-t border-line px-5 py-4" : ""}`}>
        <Botao onClick={salvar} carregando={salvando} className={`flex-1 sm:flex-none ${PRINCIPAL}`}>
          {rotuloSalvar}
        </Botao>
        <Botao variante="secundario" onClick={aoPular} disabled={salvando} className="flex-1 sm:flex-none">
          {rotuloPular}
        </Botao>
      </div>
  );
  if (fixo)
    return (
      <>
        <div className={`flex min-h-0 flex-1 flex-col gap-4 px-5 py-4 ${ROLAGEM}`}>{campos}</div>
        {botoes}
      </>
    );
  return (
    <div className="flex flex-col gap-4">
      {campos}
      {botoes}
    </div>
  );
}

function Revisao({ fila, aoMudar, aoSair }: { fila: ItemCaderno[]; aoMudar: (id: string, m: Partial<ItemCaderno>) => void; aoSair: () => void }) {
  const [pos, setPos] = useState(0);
  const item = fila[pos];
  const [questao, setQuestao] = useState<QuestaoCaderno | null>(null);
  const [carregadaDe, setCarregadaDe] = useState<string | null>(null);
  const [erroCarga, setErroCarga] = useState("");
  const [letra, setLetra] = useState<string | null>(null);
  const [resposta, setResposta] = useState<RespostaRevisao | null>(null);
  const [erro, setErro] = useState("");
  const [respondendo, iniciar] = useTransition();

  const [tentativa, setTentativa] = useState(0);
  // Carrega a questão da vez (sem gabarito).
  const idAtual = item?.questaoId;
  useEffect(() => {
    if (!idAtual) return;
    let vivo = true;
    buscarQuestao(idAtual)
      .then((q) => vivo && (setQuestao(q), setCarregadaDe(idAtual)))
      .catch((e: Error) => vivo && setErroCarga(e.message));
    return () => {
      vivo = false;
    };
  }, [idAtual, tentativa]);

  const proxima = () => {
    setLetra(null);
    setResposta(null);
    setErro("");
    setQuestao(null);
    setErroCarga("");
    if (pos + 1 >= fila.length) aoSair();
    else setPos(pos + 1);
  };

  const responder = () =>
    letra &&
    iniciar(async () => {
      setErro("");
      try {
        const r = await responderRevisao(item.questaoId, letra);
        setResposta(r);
        aoMudar(item.questaoId, { etapa: r.etapa, proximaRevisao: r.proximaRevisao ?? item.proximaRevisao, arquivada: r.arquivada, atualizada: false });
      } catch (e) {
        setErro((e as Error).message);
      }
    });

  if (!item) return null;
  const progresso = Math.round(((pos + (resposta ? 1 : 0)) / fila.length) * 100);

  const texto = questao?.texto && (
    <Cartao className="flex flex-col gap-2 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold">{questao.texto.titulo}</span>
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="sm" className="lg:hidden">
              Ler texto inteiro
            </Button>
          </SheetTrigger>
          <SheetContent side="bottom" className={JANELA}>
            <SheetHeader className="shrink-0 border-b border-line px-5 py-4">
              <SheetTitle>{questao.texto.titulo}</SheetTitle>
            </SheetHeader>
            <div className={`min-h-0 flex-1 px-5 py-4 ${ROLAGEM}`}>
              <p className="text-base whitespace-pre-line">{questao.texto.conteudo}</p>
              {questao.texto.fonte && <p className="mt-3 text-xs text-muted">{questao.texto.fonte}</p>}
            </div>
          </SheetContent>
        </Sheet>
      </div>
      <p className="line-clamp-3 text-sm whitespace-pre-line text-muted lg:line-clamp-none lg:text-base lg:text-fg">{questao.texto.conteudo}</p>
      {questao.texto.fonte && <p className="hidden text-xs text-muted lg:block">{questao.texto.fonte}</p>}
    </Cartao>
  );

  return (
    <div className="flex flex-col gap-5">
      <Toaster position="top-center" />
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm text-muted tabular-nums">
            Revisão · {pos + 1} de {fila.length}
          </span>
          <Button variant="ghost" size="sm" onClick={aoSair}>
            Sair
          </Button>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={progresso} aria-valuemin={0} aria-valuemax={100} aria-label="Progresso da revisão">
          <div className="h-full rounded-full bg-grafico transition-[width]" style={{ width: `${progresso}%` }} />
        </div>
      </div>

      <Origem item={item} />

      <div className={questao?.texto ? "grid gap-5 lg:grid-cols-2" : "flex flex-col gap-5"}>
        {questao?.texto && <div className="lg:order-1">{texto}</div>}
        <div className="flex min-w-0 flex-col gap-4">
          {!resposta && (
            <Cartao className="flex flex-col gap-2 p-4">
              <span className="text-sm text-muted">Sua anotação</span>
              <span className="font-semibold">{item.gancho}</span>
              {item.regra && <p className="text-sm text-grafico-texto">A regra aparece depois que você responder</p>}
            </Cartao>
          )}

          {erroCarga ? (
            <Cartao className="flex flex-col items-start gap-3 p-5">
              <p role="alert" className="text-sm text-warn">{erroCarga}</p>
              <Botao variante="secundario" tamanho="sm" onClick={() => (setErroCarga(""), setTentativa((t) => t + 1))}>
                Tentar de novo
              </Botao>
            </Cartao>
          ) : !questao || carregadaDe !== item.questaoId ? (
            <div className="flex flex-col gap-3" aria-busy="true">
              <div className="h-20 animate-pulse rounded-lg bg-line" />
              {[0, 1, 2, 3].map((k) => (
                <div key={k} className="h-12 animate-pulse rounded-lg bg-line" />
              ))}
            </div>
          ) : (
            <>
              <p className="text-lg whitespace-pre-line">{questao.enunciado}</p>
              <div role="radiogroup" aria-label="Alternativas" className="flex flex-col gap-2">
                {questao.alternativas.map((a) => {
                  const certa = resposta && a.letra === resposta.gabarito;
                  const errada = resposta && a.letra === letra && !resposta.correta;
                  return (
                    <button
                      key={a.letra}
                      type="button"
                      role="radio"
                      aria-checked={letra === a.letra}
                      disabled={Boolean(resposta) || respondendo}
                      onClick={() => setLetra(a.letra)}
                      className={`flex gap-3 rounded-lg border px-4 py-3 text-left text-base focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none enabled:hover:bg-line ${
                        certa ? "border-ok" : errada ? "border-warn" : letra === a.letra ? "border-fg bg-line" : "border-line bg-surface"
                      }`}
                    >
                      <span className="font-semibold">{a.letra}</span>
                      <span>{a.texto}</span>
                    </button>
                  );
                })}
              </div>

              {erro && (
                <p role="alert" className="text-sm text-warn">
                  {erro}
                </p>
              )}

              {!resposta ? (
                <Botao onClick={responder} disabled={!letra} carregando={respondendo} className={`w-full sm:w-auto sm:self-start ${PRINCIPAL}`}>
                  Responder
                </Botao>
              ) : (
                <>
                  <Cartao className={`flex flex-col gap-2 p-4 ${resposta.correta ? "border-ok" : "border-warn"}`}>
                    <p className="text-sm">
                      <span className="font-semibold">{resposta.correta ? "Acertou." : "Errou de novo."}</span>{" "}
                      <span className="text-muted">
                        {resposta.correta
                          ? resposta.arquivada
                            ? "A questão foi arquivada."
                            : `Próxima revisão em ${dataBR(resposta.proximaRevisao ?? "")}.`
                          : `A certa é a ${resposta.gabarito}. Volta para 24h.`}
                      </span>
                    </p>
                    {resposta.comentario && <p className="text-sm whitespace-pre-line">{resposta.comentario}</p>}
                  </Cartao>
                  <section className="flex flex-col gap-3">
                    <h2 className="text-xl font-semibold">Anote no caderno</h2>
                    <Anotacao
                      key={item.questaoId}
                      item={item}
                      rotuloSalvar={pos + 1 >= fila.length ? "Salvar e terminar" : "Salvar e próxima"}
                      rotuloPular={item.regra || item.diagnostico ? "Próxima" : "Anotar depois"}
                      aoSalvar={(regra, diagnostico) => {
                        aoMudar(item.questaoId, { regra, diagnostico });
                        proxima();
                      }}
                      aoPular={proxima}
                    />
                  </section>
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
