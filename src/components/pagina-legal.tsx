import { SiteFooter, SiteHeader } from "@/components/site-header";
import { Container } from "@/components/ui";

/** Moldura das páginas de texto legal (termos, privacidade). */
export function PaginaLegal({ titulo, atualizado, children }: { titulo: string; atualizado: string; children: React.ReactNode }) {
  return (
    <>
      <SiteHeader />
      <main>
        <Container className="flex max-w-[760px] flex-col gap-6 pt-10 pb-16">
          <div className="flex flex-col gap-1.5">
            <h1 className="text-[32px] leading-tight font-bold tracking-tight">{titulo}</h1>
            <p className="text-sm text-muted">Última atualização: {atualizado}</p>
          </div>
          <div className="flex max-w-[70ch] flex-col gap-4 text-base leading-relaxed [&_h2]:mt-4 [&_h2]:text-xl [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_a]:text-accent-text [&_a:hover]:underline">
            {children}
          </div>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
