import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { Container } from "@/components/ui";
import { exigirUsuario } from "@/lib/auth";
import { criarClienteServidor } from "@/lib/supabase/servidor";
import { FormVerificar } from "./form-verificar";

export const metadata: Metadata = { title: "Verificação em duas etapas", robots: { index: false } };

/** Só caminhos internos, para o ?proximo= não levar para fora do site. */
function destinoSeguro(proximo: string | string[] | undefined) {
  const p = typeof proximo === "string" ? proximo : "";
  return p.startsWith("/") && !p.startsWith("//") ? p : "/admin";
}

async function Conteudo({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const proximo = destinoSeguro((await searchParams).proximo);
  const usuario = await exigirUsuario(`/admin/verificar?proximo=${encodeURIComponent(proximo)}`);
  if (usuario.papel !== "admin") redirect("/painel");
  if (usuario.aal === "aal2") redirect(proximo);
  const supabase = await criarClienteServidor();
  const { data } = await supabase.auth.mfa.listFactors();
  return <FormVerificar cadastrado={Boolean(data?.totp.length)} proximo={proximo} />;
}

export default function VerificarPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return (
    <Container className="flex justify-center py-10">
      <Suspense>
        <Conteudo searchParams={searchParams} />
      </Suspense>
    </Container>
  );
}
