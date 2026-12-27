import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { getUsuario } from "@/lib/auth";
import { dadosDoFim } from "@/lib/fim-simulado";
import { PIAO, VIEWBOX } from "@/components/logo";

/** "2h41min", "38min", "2min36s", "45s". */
function tempo(seg: number) {
  const s = Math.max(0, Math.round(seg));
  if (s >= 3600) return `${Math.floor(s / 3600)}h${String(Math.floor((s % 3600) / 60)).padStart(2, "0")}min`;
  if (s >= 600) return `${Math.round(s / 60)}min`;
  if (s >= 60) return `${Math.floor(s / 60)}min${String(s % 60).padStart(2, "0")}s`;
  return `${s}s`;
}

/**
 * Imagem do Stories (1080x1920) do resultado do próprio aluno: última tentativa entregue.
 * ?nota=0 troca a nota por "Simulado concluído". Sem nome nem e-mail.
 */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const usuario = await getUsuario();
  if (!usuario) return new Response("Entre na sua conta.", { status: 401 });
  const fim = await dadosDoFim(usuario.id, id);
  if (!fim) return new Response("Simulado não entregue.", { status: 404 });
  const fonte = (n: string) => readFile(path.join(process.cwd(), "src/assets/fonts", n));
  const [regular, negrito] = await Promise.all([fonte("inter-latin-400-normal.woff"), fonte("inter-latin-700-normal.woff")]);
  const comNota = new URL(req.url).searchParams.get("nota") !== "0";
  const etiqueta = [fim.orgaoCurto, fim.cargo, fim.simulado.titulo].filter(Boolean).join(" · ").toUpperCase();
  const porQuestao = fim.duracaoSeg != null && fim.total ? fim.duracaoSeg / fim.total : null;
  const bloco = { display: "flex", flexDirection: "column" as const, flex: 1, padding: "36px 36px", borderRadius: 28, background: "#262624", border: "2px solid #31302E" };

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#141413", color: "#FFFFFF", padding: "300px 96px 0", fontFamily: "Inter" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <svg width={60} height={60} viewBox={VIEWBOX}>
            <path d={PIAO} fill="#FFFFFF" fillRule="evenodd" />
          </svg>
          <span style={{ fontSize: 44, fontWeight: 700 }}>Totem Simulados</span>
        </div>
        <div style={{ display: "flex", marginTop: 64 }}>
          <span style={{ fontSize: 34, fontWeight: 700, letterSpacing: 3, color: "#C4B5FD", background: "#2E2350", padding: "14px 22px", borderRadius: 12 }}>{etiqueta}</span>
        </div>
        {comNota ? (
          <div style={{ display: "flex", flexDirection: "column", marginTop: 72 }}>
            <span style={{ fontSize: 40, color: "#A3A29E" }}>Minha nota</span>
            <span style={{ fontSize: 300, fontWeight: 700, letterSpacing: -12, lineHeight: 1 }}>{fim.nota}%</span>
            <span style={{ fontSize: 48, marginTop: 24 }}>{`${fim.acertos} de ${fim.total} questões`}</span>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", marginTop: 72 }}>
            <span style={{ fontSize: 130, fontWeight: 700, letterSpacing: -4, lineHeight: 1.05 }}>Simulado concluído.</span>
            <span style={{ fontSize: 48, marginTop: 32 }}>{`${fim.total} questões, prova inteira`}</span>
          </div>
        )}
        {fim.duracaoSeg != null && (
          <div style={{ display: "flex", gap: 24, marginTop: 100 }}>
            <div style={bloco}>
              <span style={{ fontSize: 32, color: "#A3A29E" }}>Tempo de prova</span>
              <span style={{ fontSize: 68, fontWeight: 700, marginTop: 12 }}>{tempo(fim.duracaoSeg)}</span>
            </div>
            {porQuestao != null && (
              <div style={bloco}>
                <span style={{ fontSize: 32, color: "#A3A29E" }}>Por questão</span>
                <span style={{ fontSize: 68, fontWeight: 700, marginTop: 12 }}>{tempo(porQuestao)}</span>
              </div>
            )}
          </div>
        )}
        <div style={{ display: "flex", flexDirection: "column", marginTop: 110 }}>
          <span style={{ fontSize: 40, color: "#A3A29E" }}>Treinando com</span>
          <span style={{ fontSize: 64, fontWeight: 700, color: "#8FB1EC" }}>@totemsimulados</span>
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1920,
      fonts: [
        { name: "Inter", data: regular, weight: 400, style: "normal" },
        { name: "Inter", data: negrito, weight: 700, style: "normal" },
      ],
      headers: { "Cache-Control": "private, no-store" } },
  );
}
