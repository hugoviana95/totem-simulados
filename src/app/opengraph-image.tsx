import { ImageResponse } from "next/og";

export const alt = "Totem Simulados · Simulados para concursos públicos";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Imagem de prévia ao compartilhar o link (WhatsApp, Instagram, Google). */
export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "#141413",
          color: "#faf9f5",
        }}
      >
        <div style={{ fontSize: 40, color: "#8a8a86", marginBottom: 24 }}>totemsimulados.com.br</div>
        <div style={{ fontSize: 96, fontWeight: 700, letterSpacing: "-0.03em" }}>Totem Simulados</div>
        <div style={{ fontSize: 44, marginTop: 24, color: "#d4d2c8", maxWidth: 1000 }}>
          Simulados para concursos no estilo da banca, com gabarito comentado e correção na hora.
        </div>
      </div>
    ),
    size,
  );
}
