"use server";

import { getUsuario } from "@/lib/auth";
import { criarClienteServidor } from "@/lib/supabase/servidor";

type Cadastro = { erro: string } | { fator: string; qr: string; segredo: string };

/** Só o admin chega aqui; o resto não tem duas etapas. */
async function clienteDoAdmin() {
  const usuario = await getUsuario();
  if (usuario?.papel !== "admin") return null;
  return criarClienteServidor();
}

/**
 * Primeira vez: cria o código do aplicativo autenticador (TOTP) e devolve o QR.
 * Um cadastro anterior não confirmado é apagado antes, para não acumular.
 */
export async function iniciarCadastro(): Promise<Cadastro> {
  const supabase = await clienteDoAdmin();
  if (!supabase) return { erro: "Só a administração usa a verificação em duas etapas." };
  const { data: fatores } = await supabase.auth.mfa.listFactors();
  if (fatores?.totp.length) return { erro: "O aplicativo já está cadastrado. Recarregue a página e digite o código." };
  for (const f of fatores?.all ?? []) if (f.status !== "verified") await supabase.auth.mfa.unenroll({ factorId: f.id });
  const { data, error } = await supabase.auth.mfa.enroll({ factorType: "totp", friendlyName: "Totem Simulados (admin)" });
  if (error || !data) {
    console.error("duas etapas: enroll", error);
    return { erro: "Não foi possível gerar o QR code. Tente de novo." };
  }
  return { fator: data.id, qr: data.totp.qr_code, segredo: data.totp.secret };
}

/** Confere o código de 6 números. Certo, a sessão passa a ter as duas etapas (aal2). */
export async function confirmarCodigo(codigo: string, fatorNovo?: string): Promise<{ erro?: string }> {
  const supabase = await clienteDoAdmin();
  if (!supabase) return { erro: "Só a administração usa a verificação em duas etapas." };
  if (!/^\d{6}$/.test(codigo)) return { erro: "Digite os 6 números do aplicativo." };
  let fator = fatorNovo;
  if (!fator) {
    const { data } = await supabase.auth.mfa.listFactors();
    fator = data?.totp[0]?.id;
  }
  if (!fator) return { erro: "Nenhum aplicativo cadastrado. Recarregue a página." };
  const { error } = await supabase.auth.mfa.challengeAndVerify({ factorId: fator, code: codigo });
  if (error) {
    console.error("duas etapas: verify", error.code ?? error.message);
    return { erro: "Código errado ou vencido. Confira o relógio do celular e digite o código que está na tela agora." };
  }
  return {};
}
