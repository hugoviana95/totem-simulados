type Ponto = { rotulo: string; nota: number };

/**
 * Linha da nota por simulado (0–100%). Ocupa toda a altura do bloco: a linha é um SVG esticado
 * (traço sem distorção) e os rótulos e pontos são HTML posicionados em %, para não deformar.
 */
export function GraficoEvolucao({ pontos }: { pontos: Ponto[] }) {
  // Posição horizontal de cada ponto, em % da área do gráfico (com folga nas pontas).
  const x = (i: number) => (pontos.length === 1 ? 50 : 6 + (i * 88) / (pontos.length - 1));
  // % a partir do topo. Nota negativa (Certo ou Errado, erro desconta) fica no piso do gráfico; o rótulo mostra o valor.
  const y = (v: number) => 100 - Math.min(100, Math.max(0, v));
  const resumo = pontos.map((p) => `${p.rotulo}: ${p.nota}%`).join(", ");

  return (
    <div role="img" aria-label={`Evolução da nota. ${resumo}`} className="flex min-h-52 flex-1 gap-2">
      {/* Eixo Y */}
      <div aria-hidden="true" className="relative w-9 flex-none pt-2 pb-6 font-mono text-xs text-muted">
        <div className="relative h-full">
          {[100, 50, 0].map((v) => (
            <span key={v} className="absolute right-0 -translate-y-1/2" style={{ top: `${y(v)}%` }}>
              {v}%
            </span>
          ))}
        </div>
      </div>
      <div aria-hidden="true" className="flex min-w-0 flex-1 flex-col">
        {/* Área do gráfico: estica para ocupar a altura disponível */}
        <div className="relative my-2 flex-1">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
            {[100, 50, 0].map((v) => (
              <line key={v} x1="0" y1={y(v)} x2="100" y2={y(v)} stroke="var(--line)" vectorEffect="non-scaling-stroke" />
            ))}
            <polyline
              points={pontos.map((p, i) => `${x(i)},${y(p.nota)}`).join(" ")}
              fill="none"
              stroke="var(--grafico)"
              strokeWidth="3"
              strokeLinejoin="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {pontos.map((p, i) => {
            const ultimo = i === pontos.length - 1;
            return (
              <span
                key={p.rotulo}
                className="absolute -translate-x-1/2 -translate-y-1/2"
                style={{ left: `${x(i)}%`, top: `${y(p.nota)}%` }}
              >
                <span className={`block rounded-full bg-grafico ${ultimo ? "h-3 w-3" : "h-2.5 w-2.5"}`} />
                {ultimo && (
                  <span className="absolute bottom-full left-1/2 mb-1.5 -translate-x-1/2 text-xs font-semibold text-fg tabular-nums">
                    {p.nota}%
                  </span>
                )}
              </span>
            );
          })}
        </div>
        {/* Eixo X */}
        <div className="relative h-4 font-mono text-xs text-muted">
          {pontos.map((p, i) => (
            <span key={p.rotulo} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${x(i)}%` }}>
              {p.rotulo}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
