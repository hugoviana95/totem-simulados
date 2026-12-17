type Ponto = { rotulo: string; nota: number };

/** Linha simples da nota por simulado (0–100%). */
export function GraficoEvolucao({ pontos }: { pontos: Ponto[] }) {
  const L = 48, R = 460, T = 20, B = 160;
  const x = (i: number) => (pontos.length === 1 ? (L + R) / 2 : L + 32 + (i * (R - L - 64)) / (pontos.length - 1));
  const y = (v: number) => B - (v / 100) * (B - T);
  const ultimo = pontos[pontos.length - 1];
  const resumo = pontos.map((p) => `${p.rotulo}: ${p.nota}%`).join(", ");

  return (
    <svg role="img" aria-label={`Evolução da nota. ${resumo}`} viewBox="0 0 480 200" className="h-auto w-full">
      {[100, 50, 0].map((v) => (
        <g key={v}>
          <line x1={L} y1={y(v)} x2={R} y2={y(v)} stroke="var(--line)" />
          <text x={L - 8} y={y(v) + 4} fontSize="11" fill="var(--muted)" textAnchor="end" className="font-mono">
            {v}%
          </text>
        </g>
      ))}
      <polyline
        points={pontos.map((p, i) => `${x(i)},${y(p.nota)}`).join(" ")}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      {pontos.map((p, i) => (
        <g key={p.rotulo}>
          <circle cx={x(i)} cy={y(p.nota)} r={i === pontos.length - 1 ? 6 : 5} fill="var(--accent)" />
          <text x={x(i)} y="188" fontSize="11" fill="var(--muted)" textAnchor="middle" className="font-mono">
            {p.rotulo}
          </text>
        </g>
      ))}
      <text x={x(pontos.length - 1)} y={y(ultimo.nota) - 14} fontSize="12" fontWeight="600" fill="var(--fg)" textAnchor="middle">
        {ultimo.nota}%
      </text>
    </svg>
  );
}
