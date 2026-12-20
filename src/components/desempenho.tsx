import { Cartao } from "./ui";
import { RANKING_MINIMO, pontuarComRegra, type CorteHistorico, type Simulado } from "@/lib/dados";

function fmt(n: number) {
  return n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
}

/**
 * Cartão de posição. Até o simulado ter RANKING_MINIMO participantes, mostra quanto falta
 * para o ranking abrir (um ranking com poucas pessoas mais desanima do que ajuda).
 */
export function CartaoRanking({
  simulado,
  posicao,
}: {
  simulado: Simulado;
  posicao: number;
}) {
  const aberto = simulado.participantes >= RANKING_MINIMO;
  if (aberto) {
    return (
      <Cartao className="flex flex-col gap-1.5 p-5">
        <span className="text-[13px] text-muted">Posição no ranking</span>
        <span className="text-4xl font-bold tracking-[-0.03em]">#{posicao}</span>
        <span className="font-mono text-[13px] text-muted">de {simulado.participantes} candidatos</span>
      </Cartao>
    );
  }
  const pct = Math.round((simulado.participantes / RANKING_MINIMO) * 100);
  return (
    <Cartao className="flex flex-col gap-2 p-5">
      <span className="text-[13px] text-muted">Ranking</span>
      <span className="text-xl leading-tight font-semibold">Abre com {RANKING_MINIMO} participantes</span>
      <div className="h-1.5 rounded-md bg-line" aria-hidden="true">
        <div className="h-1.5 rounded-md bg-accent" style={{ width: `${pct}%` }} />
      </div>
      <span className="font-mono text-[13px] text-muted">
        {simulado.participantes} de {RANKING_MINIMO} até agora
      </span>
    </Cartao>
  );
}

/** Compara o resultado do aluno com a nota de corte de provas anteriores, pela regra de cada prova. */
export function ComparacaoCortes({
  simulado,
  acertos,
  erros,
  titulo = "Comparado com as provas anteriores",
}: {
  simulado: Simulado;
  acertos: number;
  erros: number;
  titulo?: string;
}) {
  const cortes = simulado.cortes ?? [];
  if (cortes.length === 0) return null;

  return (
    <Cartao className="flex flex-col gap-5 p-6">
      <div className="flex flex-col gap-1">
        <h2 className="text-base font-semibold">{titulo}</h2>
        <p className="text-sm text-muted">
          Sua nota neste simulado, calculada pela regra de cada prova, contra a nota de corte da objetiva naquele ano.
        </p>
      </div>
      <ul className="grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] gap-4">
        {cortes.map((c) => (
          <LinhaCorte key={c.ano} corte={c} nota={pontuarComRegra(acertos, erros, c)} banca={simulado.banca} />
        ))}
      </ul>
      <p className="text-xs leading-relaxed text-muted">
        Nota de corte aqui é a menor nota da ampla concorrência entre quem seguiu para a redação. Não é a nota de
        aprovação final, que depende também da redação e das outras fases. Fontes:{" "}
        {cortes.map((c, i) => (
          <span key={c.ano}>
            {i > 0 && " · "}
            <a href={c.fonte.url} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:text-fg">
              {c.fonte.nome}
            </a>
          </span>
        ))}
        .
      </p>
    </Cartao>
  );
}

function LinhaCorte({ corte, nota, banca }: { corte: CorteHistorico; nota: number; banca: string }) {
  const passou = nota >= corte.nota;
  const falta = corte.nota - nota;
  const pctNota = Math.min(100, (nota / corte.maximo) * 100);
  const pctCorte = (corte.nota / corte.maximo) * 100;

  return (
    <li className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-4">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-mono text-xs tracking-[0.06em] text-muted uppercase">
          {corte.cargo} · {banca} {corte.ano}
        </span>
        <span className="font-mono text-xs text-muted">corte {fmt(corte.nota)}</span>
      </div>
      <span className={`text-[17px] leading-snug font-semibold ${passou ? "text-ok" : "text-warn"}`}>
        {passou
          ? `Você teria passado da objetiva em ${corte.ano}`
          : falta <= 1
            ? `Faltaria ${fmt(falta)} ponto para o corte de ${corte.ano}`
            : `Faltariam ${fmt(falta)} pontos para o corte de ${corte.ano}`}
      </span>
      <div
        className="relative h-2 rounded-md bg-line"
        role="img"
        aria-label={`Sua nota ${fmt(nota)} de ${corte.maximo}; corte ${fmt(corte.nota)}`}
      >
        <div className={`h-2 rounded-md ${passou ? "bg-ok-fill" : "bg-warn-fill"}`} style={{ width: `${pctNota}%` }} />
        <div className="absolute -top-1 h-4 w-0.5 bg-fg" style={{ left: `calc(${pctCorte}% - 1px)` }} />
      </div>
      <span className="font-mono text-[13px] text-muted">
        sua nota {fmt(nota)} / {corte.maximo}
        {corte.descontoPorErro > 0 && ` (com desconto de ${fmt(corte.descontoPorErro)} por erro)`}
      </span>
    </li>
  );
}
