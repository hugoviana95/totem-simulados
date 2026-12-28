"use server";

import { registrarOrigem } from "@/lib/origem-servidor";

import { cookies, headers } from "next/headers";
import { COOKIE_EVENTO, eventoCadastro } from "@/lib/pixel";
import { redirect } from "next/navigation";
import { supabaseConfigurado } from "@/lib/supabase/config";
import { criarClienteServidor } from "@/lib/supabase/servidor";

export type EstadoForm =
  | {
      erro?: string;
      aviso?: string;
      /** Conta nova criada agora (id do usuário): o navegador dispara o evento de cadastro do pixel. */
      cadastroNovo?: string;
      /** O que a pessoa digitou (menos a senha), para não apagar o formulário após um erro. */
      campos?: Record<string, string>;
    }
  | undefined;

function camposDigitados(form: FormData) {
  const campos: Record<string, string> = {};
  for (const nome of ["nome", "email", "whatsapp"]) {
    const v = form.get(nome);
    if (typeof v === "string") campos[nome] = v;
  }
  return campos;
}

const NAO_CONFIGURADO = "O login ainda não está ligado ao banco (faltam as chaves do Supabase no .env.local).";

/** Só aceita caminhos internos (evita redirecionar para outro site). */
function destinoSeguro(proximo: FormDataEntryValue | null) {
  const s = typeof proximo === "string" ? proximo : "";
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\") ? s : "/painel";
}

async function origem() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

function traduzirErro(mensagem: string) {
  const m = mensagem.toLowerCase();
  if (m.includes("invalid login credentials")) return "E-mail ou senha incorretos.";
  if (m.includes("email not confirmed")) return "Confirme seu e-mail pelo link que enviamos antes de entrar.";
  if (m.includes("already registered") || m.includes("already been registered")) return "Já existe uma conta com esse e-mail. Use “Já tenho conta”.";
  if (m.includes("password")) return "A senha precisa ter pelo menos 8 caracteres.";
  if (m.includes("rate limit")) return "Muitas tentativas seguidas. Espere alguns minutos e tente de novo.";
  return "Não deu certo agora. Tente de novo em instantes.";
}

export async function entrar(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  if (!supabaseConfigurado) return { erro: NAO_CONFIGURADO, campos: camposDigitados(form) };
  const email = String(form.get("email") ?? "").trim();
  const senha = String(form.get("senha") ?? "");
  if (!email || !senha) return { erro: "Preencha e-mail e senha.", campos: camposDigitados(form) };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
  if (error) return { erro: traduzirErro(error.message), campos: camposDigitados(form) };
  redirect(destinoSeguro(form.get("proximo")));
}

export async function cadastrar(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  if (!supabaseConfigurado) return { erro: NAO_CONFIGURADO, campos: camposDigitados(form) };
  const nome = String(form.get("nome") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const senha = String(form.get("senha") ?? "");
  const whatsapp = String(form.get("whatsapp") ?? "").trim();
  const avisos = form.get("avisos") === "on";
  if (!nome || !email) return { erro: "Preencha nome e e-mail.", campos: camposDigitados(form) };
  if (senha.length < 8) return { erro: "A senha precisa ter pelo menos 8 caracteres.", campos: camposDigitados(form) };

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.auth.signUp({
    email,
    password: senha,
    options: {
      data: { nome, whatsapp, avisos },
      emailRedirectTo: `${await origem()}/auth/confirmar?proximo=${encodeURIComponent(destinoSeguro(form.get("proximo")))}`,
    },
  });
  if (error) return { erro: traduzirErro(error.message), campos: camposDigitados(form) };
  if (!data.session) {
    // O cadastro conta aqui, ao enviar o formulário: o link do e-mail muitas vezes abre em outro navegador
    // (app de e-mail, celular), sem o pixel nem a sessão. E-mail já cadastrado volta sem identities.
    const novo = data.user && (data.user.identities?.length ?? 0) > 0 ? data.user.id : undefined;
    if (novo) await registrarOrigem(novo);
    return {
      aviso: `Enviamos um link de confirmação para ${email}. Abra o e-mail para ativar a conta.`,
      cadastroNovo: novo,
      campos: camposDigitados(form),
    };
  }
  if (data.user) await registrarOrigem(data.user.id);
  (await cookies()).set(COOKIE_EVENTO, eventoCadastro(data.user?.id), { path: "/", maxAge: 600 });
  redirect(destinoSeguro(form.get("proximo")));
}

export async function esqueciSenha(_: EstadoForm, form: FormData): Promise<EstadoForm> {
  if (!supabaseConfigurado) return { erro: NAO_CONFIGURADO, campos: camposDigitados(form) };
  const email = String(form.get("email") ?? "").trim();
  if (!email) return { erro: "Informe seu e-mail.", campos: camposDigitados(form) };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${await origem()}/auth/confirmar?proximo=/redefinir-senha`,
  });
  if (error && error.message.toLowerCase().includes("rate limit")) return { erro: traduzirErro(error.message), campos: camposDigitados(form) };
  // Mesma resposta exista ou não a conta, para não revelar quem é cliente.
  return {
    aviso: `Se houver uma conta com ${email}, enviamos um link para criar uma senha nova.`,
    campos: camposDigitados(form),
  };
}

export async function sair() {
  if (supabaseConfigurado) {
    const supabase = await criarClienteServidor();
    await supabase.auth.signOut();
  }
  redirect("/");
}

/** Entrar (ou criar conta) com o Google: manda para o Google e volta em /auth/confirmar. */
export async function entrarComGoogle(form: FormData) {
  if (!supabaseConfigurado) redirect("/entrar?erro=google");
  const supabase = await criarClienteServidor();
  const proximo = destinoSeguro(form.get("proximo"));
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${await origem()}/auth/confirmar?proximo=${encodeURIComponent(proximo)}` },
  });
  if (error || !data.url) redirect("/entrar?erro=google");
  redirect(data.url);
}

/**
 * Entrar com o Google pelo botão do próprio Google na página (Google Identity Services).
 * O navegador recebe o token de ID do Google e o servidor troca por uma sessão no Supabase.
 * Assim a tela do Google mostra o nosso domínio, e não o do Supabase.
 */
export async function entrarComTokenGoogle(token: string, nonce: string, proximo: string) {
  if (!supabaseConfigurado) return { erro: NAO_CONFIGURADO };
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.auth.signInWithIdToken({ provider: "google", token, nonce });
  if (error || !data.user) return { erro: "Não foi possível entrar com o Google. Tente de novo." };
  const criada = data.user.created_at ? Date.parse(data.user.created_at) : 0;
  if (Date.now() - criada < 15 * 60 * 1000) {
    await registrarOrigem(data.user.id);
    (await cookies()).set(COOKIE_EVENTO, eventoCadastro(data.user.id), { path: "/", maxAge: 600 });
  }
  redirect(destinoSeguro(proximo));
}
