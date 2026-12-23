import { LayoutAreaLogada } from "@/components/app-header";

/** Área logada: o painel lateral fica montado e só o conteúdo da página troca ao navegar. */
export default function Layout({ children }: LayoutProps<"/">) {
  return <LayoutAreaLogada>{children}</LayoutAreaLogada>;
}
