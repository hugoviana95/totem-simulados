import { BotaoLink, Container } from "@/components/ui";

export const metadata = { title: "Página não encontrada" };

export default function NaoEncontrada() {
  return (
    <Container className="flex flex-col items-start gap-4 py-24">
      <p className="text-sm font-medium text-muted tabular-nums">Erro 404</p>
      <h1 className="text-[32px] leading-tight font-bold tracking-tight">Página não encontrada</h1>
      <p className="max-w-[60ch] text-base leading-relaxed text-muted">
        O endereço pode ter mudado ou o simulado pode ter saído do catálogo. Confira o link ou volte para a lista de
        simulados.
      </p>
      <div className="flex flex-wrap gap-3">
        <BotaoLink href="/simulados">Ver simulados</BotaoLink>
        <BotaoLink href="/" variante="secundario">
          Página inicial
        </BotaoLink>
      </div>
    </Container>
  );
}
