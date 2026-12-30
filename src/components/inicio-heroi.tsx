import { BotaoLink } from "@/components/ui";
import { PalcoInclinado } from "./palco-inclinado";

/** Topo da página inicial: título, texto e três cartões decorativos (dados de exemplo, aria-hidden). */
export function InicioHeroi() {
  return (
    <section className="grid gap-12 pt-14 pb-16 min-[960px]:grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)] min-[960px]:items-center min-[960px]:gap-16 min-[960px]:pt-24 min-[960px]:pb-28">
      <div>
        <p className="inicio-surge inline-flex items-center gap-2.5 text-[13px] font-medium tracking-[.01em] text-muted" style={{ animationDelay: "0ms" }}>
          <span aria-hidden="true" className="size-1.5 rounded-full bg-ok-fill" />
          Simulados para concursos públicos
        </p>
        <h1 className="mt-5 text-[clamp(44px,7.2vw,88px)] leading-[.98] font-bold tracking-[-0.048em]">
          <span className="inicio-linha"><span style={{ animationDelay: "40ms" }}>A prova,</span></span>{" "}
          <span className="inicio-linha"><span style={{ animationDelay: "120ms" }}>antes da</span></span>{" "}
          <span className="inicio-linha"><span style={{ animationDelay: "180ms" }} className="text-faint">prova.</span></span>
        </h1>
        <p className="inicio-surge mt-6 max-w-[30em] text-[clamp(17px,1.6vw,19px)] leading-[1.55] text-muted" style={{ animationDelay: "260ms" }}>
          Simulados no estilo da banca do seu edital, com nota na hora, tempo por questão e comparação com o mínimo do
          edital. Para você chegar no dia sabendo onde está.
        </p>
        <div className="inicio-surge mt-8" style={{ animationDelay: "320ms" }}>
          <BotaoLink href="#concurso" tamanho="lg" className="h-12! px-5! text-[15px]!">
            Escolher meu concurso
          </BotaoLink>
        </div>
      </div>

      <PalcoInclinado>
        <div className="inicio-cartao absolute top-0 left-0 z-[2] w-[72%] rounded-2xl border border-line bg-surface p-4 min-[960px]:top-[4%] min-[960px]:left-[4%] min-[960px]:w-[64%] min-[960px]:rounded-[20px] min-[960px]:p-[22px]" style={{ animationDelay: "280ms" }}>
          <span className="inline-block rounded-md bg-tag-soft px-2 py-1 text-[11px] font-semibold tracking-[.06em] text-tag-text">PC PE · AGENTE · SIMULADO 1</span>
          <p className="mt-3.5 text-xs font-medium text-muted">Sua nota</p>
          <p className="mt-2.5 text-[52px] leading-none font-bold tracking-[-0.05em] tabular-nums min-[960px]:text-[72px]">
            41<span className="text-[.5em] tracking-[-0.02em] text-faint"> /60</span>
          </p>
          <div className="relative mt-4 h-1.5 rounded-[3px] bg-line">
            <b className="inicio-barra absolute inset-y-0 right-[32%] left-0 rounded-[3px] bg-ok-fill" style={{ animationDelay: "700ms" }} />
            <u className="absolute -top-1 left-1/2 h-3.5 w-0.5 bg-fg" />
          </div>
          <p className="mt-2 flex justify-between text-xs text-muted tabular-nums"><span>mínimo do edital 30</span><span>+11</span></p>
        </div>
        <div className="inicio-cartao absolute top-28 right-0 z-[3] w-[60%] rounded-2xl border border-line bg-surface p-4 min-[960px]:top-[32%] min-[960px]:w-[52%] min-[960px]:rounded-[20px] min-[960px]:p-[22px]" style={{ animationDelay: "360ms" }}>
          <p className="text-xs font-medium text-muted">Tempo por questão</p>
          {[
            ["Direito Penal", "1min 52s", "82%", "760ms"],
            ["Português", "2min 18s", "64%", "800ms"],
            ["Informática", "1min 14s", "46%", "840ms"],
          ].map(([m, t, w, d]) => (
            <div key={m} className="mt-3 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-[13px] tabular-nums">
              <span>{m}</span>
              <span className="text-xs text-muted">{t}</span>
              <span className="col-span-2 block h-[5px] overflow-hidden rounded-[3px] bg-line">
                <span className="inicio-barra block h-full rounded-[3px] bg-grafico" style={{ width: w, animationDelay: d }} />
              </span>
            </div>
          ))}
        </div>
        <div className="inicio-cartao absolute bottom-0 left-[4%] z-[4] w-[68%] rounded-2xl border border-line bg-surface p-4 min-[960px]:left-[8%] min-[960px]:w-1/2 min-[960px]:rounded-[20px] min-[960px]:p-[22px]" style={{ animationDelay: "420ms" }}>
          <p className="text-xs font-medium text-muted">Caderno de erros</p>
          <p className="mt-2 text-[15px] font-semibold tracking-[-0.01em]">19 questões para revisar</p>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {["Hoje", "7 dias", "30 dias"].map((c, i) => (
              <span key={c} className={`rounded-full border border-line bg-bg px-2.5 py-[5px] text-xs ${i === 0 ? "text-fg" : "text-muted"}`}>{c}</span>
            ))}
          </div>
        </div>
      </PalcoInclinado>
    </section>
  );
}
