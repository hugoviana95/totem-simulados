import type { ReactNode } from "react";

export type PassoTrilha = { id: string; rotulo: ReactNode; estado: "feito" | "atual" | "futuro" | "prova"; marca?: ReactNode };

/**
 * Trilha até a prova, na largura toda: o 1º círculo na margem esquerda, o da prova na direita e os outros
 * distribuídos por igual. A linha vai do centro do 1º ao centro do último, sem sobra.
 */
export function Trilha({ passos, className = "" }: { passos: PassoTrilha[]; className?: string }) {
  const n = passos.length;
  const ultimoFeito = passos.map((p) => p.estado).lastIndexOf("feito");
  return (
    <ol className={`relative flex justify-between px-[11.5px] ${className}`}>
      <span aria-hidden="true" className="absolute top-[11px] right-[11.5px] left-[11.5px] h-px bg-line" />
      {ultimoFeito > 0 && n > 1 && (
        <span aria-hidden="true" className="absolute top-[11px] left-[11.5px] h-px bg-grafico" style={{ width: `calc((100% - 23px) * ${ultimoFeito / (n - 1)})` }} />
      )}
      {passos.map((p, i) => {
        const lado = i === 0 ? "self-start -ml-[11.5px] text-left" : i === n - 1 ? "self-end -mr-[11.5px] text-right" : "text-center";
        return (
          <li key={p.id} className={`relative flex w-0 flex-col items-center text-[11px] leading-[1.35] sm:text-xs ${p.estado === "atual" ? "text-fg" : "text-muted"}`}>
            <span
              className={`mb-2 grid size-[23px] flex-none place-items-center rounded-full border text-[11px] ${
                p.estado === "feito" ? "border-grafico bg-grafico text-white" : p.estado === "atual" ? "border-fg bg-fg text-bg" : "border-line bg-surface text-muted"
              }`}
            >
              {p.marca ?? (p.estado === "feito" ? "✓" : p.estado === "prova" ? "✓" : i + 1)}
            </span>
            <span className={`w-max max-w-[3.25rem] sm:max-w-[4.75rem] ${lado}`}>{p.rotulo}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** "Simulado 1" vira "S1" na trilha; leitores de tela continuam ouvindo o nome por extenso. */
export function rotuloCurto(titulo: string): ReactNode {
  const n = titulo.match(/^Simulado\s+(\d+)$/i)?.[1];
  if (!n) return titulo;
  return (
    <>
      <span aria-hidden="true">S{n}</span>
      <span className="sr-only">{titulo}</span>
    </>
  );
}
