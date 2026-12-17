import Link from "next/link";
import { Container } from "./ui";

export type Passo = { rotulo: string; href?: string };

/** Caminho da página atual (breadcrumb), mostrado logo abaixo do cabeçalho. O último passo é a página atual. */
export function Caminho({ passos, solto = false }: { passos: Passo[]; solto?: boolean }) {
  const lista = (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted">
      {passos.map((p, i) => {
        const ultimo = i === passos.length - 1;
        return (
          <li key={i} className="flex items-center gap-2">
            {ultimo || !p.href ? (
              <span aria-current={ultimo ? "page" : undefined} className={ultimo ? "text-fg" : undefined}>
                {p.rotulo}
              </span>
            ) : (
              <Link href={p.href} className="hover:text-fg hover:underline">
                {p.rotulo}
              </Link>
            )}
            {!ultimo && (
              <span aria-hidden="true" className="text-line">
                /
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
  if (solto) return <nav aria-label="Você está em">{lista}</nav>;
  return (
    <nav aria-label="Você está em" className="border-b border-line">
      <Container className="py-2.5">{lista}</Container>
    </nav>
  );
}
