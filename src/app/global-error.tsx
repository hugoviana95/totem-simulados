"use client";

/** Último recurso: falha no próprio layout. Sem CSS do site, por isso estilos simples embutidos. */
export default function ErroGeral({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="pt-BR">
      <body style={{ fontFamily: "system-ui, sans-serif", background: "#141413", color: "#f5f4ef", padding: "96px 24px" }}>
        <main style={{ maxWidth: 560, margin: "0 auto" }}>
          <h1 style={{ fontSize: 32, lineHeight: 1.15, margin: "0 0 16px" }}>O site teve um problema</h1>
          <p style={{ fontSize: 16, lineHeight: 1.6, color: "#a6a39b", margin: "0 0 24px" }}>
            Recarregue a página em alguns instantes. Se continuar, escreva para contato@totemsimulados.com.br.
          </p>
          <button
            onClick={reset}
            style={{ fontSize: 16, padding: "10px 16px", borderRadius: 8, border: "1px solid #31302e", background: "transparent", color: "#f5f4ef", cursor: "pointer" }}
          >
            Tentar de novo
          </button>
        </main>
      </body>
    </html>
  );
}
