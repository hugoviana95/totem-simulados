import type { Metadata } from "next";
import { Suspense } from "react";
import { AppHeader } from "@/components/app-header";
import { Cartao, Container, Etiqueta, EtiquetaFase } from "@/components/ui";
import { exigirAdmin } from "@/lib/auth";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import Link from "next/link";
import { alternarPublicacao } from "./acoes";
import { EnviarSimulado } from "./enviar";

export const metadata: Metadata = { title: "Gerenciar simulados · Administração" };

type Linha = {
  id: string;
  titulo: string;
  publicado: boolean;
  gratis: boolean;
  fase: "pre-edital" | "pos-edital";
  exemplo: boolean;
  atualizado_em: string | null;
  cargos: { nome: string } | null;
  concursos: { orgao_curto: string | null } | null;
};

const data = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });

async function ListaSimulados() {
  await exigirAdmin();
  const db = criarClienteAdmin();
  if (!db) return <p className="text-sm text-muted">Falta a SUPABASE_SECRET_KEY no servidor.</p>;
  const { data: linhas } = await db
    .from("simulados")
    .select("id, titulo, publicado, gratis, fase, exemplo, atualizado_em, cargos(nome), concursos(orgao_curto)")
    .order("atualizado_em", { ascending: false, nullsFirst: false });
  const lista = (linhas ?? []) as unknown as Linha[];

  return (
    <Cartao className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-line text-muted">
          <tr>
            <th className="px-4 py-2 font-medium">Simulado</th>
            <th className="px-4 py-2 font-medium">Situação</th>
            <th className="px-4 py-2 font-medium">Atualizado em</th>
            <th className="px-4 py-2 font-medium">Ações</th>
          </tr>
        </thead>
        <tbody>
          {lista.map((s) => (
            <tr key={s.id} className="border-b border-line transition-colors last:border-0 hover:bg-accent-soft">
              <td className="px-4 py-2">
                <span className="block">
                  {s.concursos?.orgao_curto} · {s.cargos?.nome} · {s.titulo}
                </span>
                <span className="text-xs text-muted">{s.id}</span>
              </td>
              <td className="px-4 py-2">
                <span className="flex flex-wrap gap-1.5">
                  <Etiqueta tom={s.publicado ? "ok" : "warn"}>{s.publicado ? "PUBLICADO" : "RASCUNHO"}</Etiqueta>
                  <Etiqueta>{s.gratis ? "GRÁTIS" : "PAGO"}</Etiqueta>
                  <EtiquetaFase fase={s.fase} />
                  {s.exemplo && <Etiqueta tom="accent">EXEMPLO</Etiqueta>}
                </span>
              </td>
              <td className="px-4 py-2 text-muted tabular-nums">{s.atualizado_em ? data.format(new Date(s.atualizado_em)) : "—"}</td>
              <td className="px-4 py-2">
                <span className="flex items-center gap-3 whitespace-nowrap">
                  <form action={alternarPublicacao}>
                    <input type="hidden" name="id" value={s.id} />
                    <input type="hidden" name="publicar" value={s.publicado ? "0" : "1"} />
                    <button
                      type="submit"
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${s.publicado ? "border-line text-muted hover:border-warn hover:text-warn" : "border-accent text-accent-text hover:bg-accent hover:text-ink"}`}
                    >
                      {s.publicado ? "Despublicar" : "Publicar"}
                    </button>
                  </form>
                  <Link href={`/admin/simulados/acessos?id=${encodeURIComponent(s.id)}`} className="text-xs font-medium text-accent-text hover:underline">
                    Liberar / acessos
                  </Link>
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Cartao>
  );
}

async function Conteudo() {
  await exigirAdmin();
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium tracking-[0.08em] text-muted uppercase">Administração</span>
        <h1 className="text-[32px] font-bold tracking-tight">Gerenciar simulados</h1>
        <p className="text-sm text-muted">
          Suba um simulado novo (JSON), publique ou despublique os que já existem e libere acesso para alunos. Se o simulado já existir, ele é atualizado (nada é apagado).
        </p>
      </div>
      <EnviarSimulado />
      <h2 className="mt-4 text-xl font-semibold">Simulados no banco</h2>
      <p className="-mt-3 text-sm text-muted">Despublicar tira o simulado do site para todos, inclusive para quem já tem acesso, até você publicar de novo. Os acessos e as notas ficam guardados.</p>
      <Suspense fallback={<p className="text-sm text-muted">Carregando...</p>}>
        <ListaSimulados />
      </Suspense>
    </>
  );
}

export default function SubirSimuladoPage() {
  return (
    <>
      <AppHeader
        caminho={[
          { rotulo: "Meu painel", href: "/painel" },
          { rotulo: "Administração", href: "/admin" },
          { rotulo: "Gerenciar simulados" },
        ]}
      />
      <main>
        <Container className="flex flex-col gap-6 pt-10 pb-16">
          <Suspense fallback={<p className="text-sm text-muted">Carregando...</p>}>
            <Conteudo />
          </Suspense>
        </Container>
      </main>
    </>
  );
}
