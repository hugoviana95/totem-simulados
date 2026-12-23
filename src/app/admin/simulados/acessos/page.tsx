import { EsqueletoLista } from "@/components/carregando";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AreaLogada } from "@/components/app-header";
import { Cartao, Container, Etiqueta } from "@/components/ui";
import { exigirAdmin } from "@/lib/auth";
import { criarClienteAdmin } from "@/lib/supabase/admin";
import { revogarAcesso } from "../acoes";
import { LiberarAcesso } from "./liberar";

export const metadata: Metadata = { title: "Acessos do simulado · Administração" };

const data = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" });
const ORIGEM: Record<string, string> = { gratis: "GRÁTIS", compra: "COMPRA", cortesia: "LIBERADO" };

type Acesso = { usuario_id: string; origem: string; criado_em: string; perfis: { nome: string | null; email: string | null } | null };

async function Conteudo({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  await exigirAdmin();
  const { id = "" } = await searchParams;
  const db = criarClienteAdmin();
  if (!db) return <p className="text-sm text-muted">Falta a SUPABASE_SECRET_KEY no servidor.</p>;
  const [{ data: simulado }, { data: linhas }] = await Promise.all([
    db.from("simulados").select("id, titulo, gratis, cargos(nome), concursos(orgao_curto)").eq("id", id).maybeSingle(),
    db.from("acessos").select("usuario_id, origem, criado_em, perfis(nome, email)").eq("simulado_id", id).order("criado_em", { ascending: false }),
  ]);
  if (!simulado) return <p className="text-sm text-muted">Simulado não encontrado.</p>;
  const s = simulado as unknown as { id: string; titulo: string; gratis: boolean; cargos: { nome: string } | null; concursos: { orgao_curto: string | null } | null };
  const acessos = (linhas ?? []) as unknown as Acesso[];

  return (
    <>
      <div className="flex flex-col gap-1.5">
        <Link href="/admin/simulados" className="text-sm text-accent-text hover:underline">
          ← Simulados
        </Link>
        <h1 className="text-[32px] leading-tight font-bold tracking-tight">
          {s.concursos?.orgao_curto} · {s.cargos?.nome} · {s.titulo}
        </h1>
        <p className="text-sm text-muted">
          Libere o simulado para um aluno sem pagamento (Pix manual, cortesia). {s.gratis && "Este simulado é grátis: qualquer aluno já pode liberar sozinho."}
        </p>
      </div>
      <Cartao className="p-5">
        <LiberarAcesso simulado={s.id} />
      </Cartao>
      <h2 className="mt-2 text-xl font-semibold">Quem tem acesso ({acessos.length})</h2>
      {acessos.length === 0 ? (
        <p className="text-sm text-muted">Ninguém ainda.</p>
      ) : (
        <Cartao className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-muted">
              <tr>
                <th className="px-4 py-2 font-medium">Aluno</th>
                <th className="px-4 py-2 font-medium">Como</th>
                <th className="px-4 py-2 font-medium">Desde</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {acessos.map((a) => (
                <tr key={a.usuario_id} className="border-b border-line transition-colors last:border-0 hover:bg-accent-soft">
                  <td className="px-4 py-2">
                    <span className="block">{a.perfis?.nome ?? "—"}</span>
                    <span className="text-xs text-muted">{a.perfis?.email}</span>
                  </td>
                  <td className="px-4 py-2">
                    <Etiqueta tom={a.origem === "cortesia" ? "accent" : undefined}>{ORIGEM[a.origem] ?? a.origem}</Etiqueta>
                  </td>
                  <td className="px-4 py-2 text-muted tabular-nums">{data.format(new Date(a.criado_em))}</td>
                  <td className="px-4 py-2 text-right">
                    <form action={revogarAcesso}>
                      <input type="hidden" name="usuario" value={a.usuario_id} />
                      <input type="hidden" name="simulado" value={s.id} />
                      <button type="submit" className="text-sm font-medium text-danger hover:underline">
                        Revogar
                      </button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Cartao>
      )}
    </>
  );
}

export default function AcessosPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  return (
    <>
      <AreaLogada
        caminho={[
          { rotulo: "Meu painel", href: "/painel" },
          { rotulo: "Administração", href: "/admin" },
          { rotulo: "Simulados", href: "/admin/simulados" },
          { rotulo: "Acessos" },
        ]}>
      <main>
        <Container className="flex flex-col gap-6 pt-10 pb-16">
          <Suspense fallback={<EsqueletoLista />}>
            <Conteudo searchParams={searchParams} />
          </Suspense>
        </Container>
      </main>
    </AreaLogada>
    </>
  );
}
