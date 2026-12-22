import "server-only";

/** Login do Google feito pelo próprio site (fluxo de código + PKCE): a tela do Google mostra o nosso domínio. */
export const GOOGLE_CLIENT_ID =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ?? "959825545815-7i2cdv355nae6vddmpq2c69rv7j145jp.apps.googleusercontent.com";

/** Só liga o botão próprio quando a chave secreta do cliente está configurada (na Vercel). */
export const googleProprioConfigurado = Boolean(process.env.GOOGLE_CLIENT_SECRET);

export const COOKIE_GOOGLE = "totem_google_oauth";

export function aleatorio(bytes = 32) {
  const b = crypto.getRandomValues(new Uint8Array(bytes));
  return Buffer.from(b).toString("base64url");
}

export async function sha256(texto: string, formato: "hex" | "base64url") {
  const d = Buffer.from(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto)));
  return formato === "hex" ? d.toString("hex") : d.toString("base64url");
}

export function destinoSeguro(p: string | null | undefined) {
  const s = p ?? "";
  return s.startsWith("/") && !s.startsWith("//") && !s.startsWith("/\\") ? s : "/painel";
}
