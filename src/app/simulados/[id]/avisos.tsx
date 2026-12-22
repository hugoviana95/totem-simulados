import { AppHeader } from "@/components/app-header";
import { BotaoLink, Cartao, Container, EtiquetaFase } from "@/components/ui";
import type { FaseEdital } from "@/lib/dados";

function formatarDuracao(min: number) {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** Tela mostrada antes de abrir a tentativa: o cronômetro só começa quando o aluno confirma. */
export function Avisos({
  simuladoId,
  titulo,
  questoes,
  duracaoMin,
  fase,
}: {
  simuladoId: string;
  titulo: string;
  questoes: number;
  duracaoMin: number;
  fase?: FaseEdital;
}) {
  const duracao = formatarDuracao(duracaoMin);
  const avisos: { titulo: string; texto: string }[] = [
    {
      titulo: "Tenha papel e caneta à mão",
      texto: "Use para rascunho, cálculos e esquemas, como no dia da prova. Separe antes de começar para não precisar levantar depois.",
    },
    {
      titulo: `Reserve ${duracao} sem interrupções`,
      texto: "Faça a prova de uma vez só. O cronômetro começa quando você clicar em iniciar e não pausa. Se sair, fechar ou recarregar a página, a tentativa é descartada e o simulado recomeça do zero.",
    },
    {
      titulo: "Afaste as distrações",
      texto: "Celular no silencioso, notificações desligadas e um lugar tranquilo. Nada de consultar material ou a internet durante a prova.",
    },
    {
      titulo: "Mantenha esta aba aberta e visível",
      texto: "O tempo de cada questão só é contado enquanto a prova está na tela. Trocar de aba ou de programa distorce essa medida.",
    },
  ];

  return (
    <>
      <AppHeader caminho={[{ rotulo: "Meu painel", href: "/painel" }, { rotulo: titulo }]} />
      <main>
        <Container className="flex justify-center pt-12 pb-16">
          <Cartao className="flex w-full max-w-[600px] flex-col gap-6 p-6 sm:p-8">
            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium text-accent-text">Antes de começar</p>
              <h1 className="text-2xl font-bold">{titulo}</h1>
              <p className="text-base text-muted tabular-nums">
                {questoes} questões · {duracao} de prova
              </p>
              {fase && (
                <div>
                  <EtiquetaFase fase={fase} />
                </div>
              )}
            </div>

            <ol className="flex flex-col gap-4">
              {avisos.map((a, i) => (
                <li key={a.titulo} className="flex gap-3">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent-text tabular-nums">
                    {i + 1}
                  </span>
                  <div className="flex flex-col gap-1">
                    <p className="font-semibold">{a.titulo}</p>
                    <p className="text-base leading-relaxed text-muted">{a.texto}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="rounded-lg border border-line bg-bg p-4 text-base leading-relaxed">
              <p className="font-semibold">Por que isso importa</p>
              <p className="mt-1 text-muted">
                O Totem mede quanto tempo você gasta em cada questão e em cada matéria. Fazendo a prova nas condições do
                dia do concurso, essas estatísticas de tempo ficam muito mais precisas e mostram onde você realmente
                perde tempo.
              </p>
            </div>

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <BotaoLink href="/painel" variante="secundario" tamanho="lg">
                Agora não
              </BotaoLink>
              <BotaoLink href={`/simulados/${simuladoId}/pdf`} tamanho="lg" prefetch={false} target="_blank">
                Baixar em PDF
              </BotaoLink>
              <BotaoLink href={`/simulados/${simuladoId}?iniciar=1`} tamanho="lg" prefetch={false}>
                Estou pronto, iniciar simulado
              </BotaoLink>
            </div>
          </Cartao>
        </Container>
      </main>
    </>
  );
}
