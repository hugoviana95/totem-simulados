"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Input } from "@/components/shadcn/input";
import { Label } from "@/components/shadcn/label";
import { Botao } from "@/components/ui";

/** Busca de aluno por nome ou e-mail no /admin: leva a /admin?busca=... (o servidor faz a busca). */
export function BuscaAluno({ inicial }: { inicial: string }) {
  const router = useRouter();
  const [texto, setTexto] = useState(inicial);
  const [buscando, iniciar] = useTransition();
  return (
    <form
      role="search"
      className="flex flex-col gap-1.5"
      onSubmit={(e) => {
        e.preventDefault();
        const q = texto.trim();
        iniciar(() => router.push(q ? `/admin?busca=${encodeURIComponent(q)}` : "/admin"));
      }}
    >
      <Label htmlFor="busca-aluno">Buscar aluno</Label>
      <div className="flex gap-2">
        <Input
          id="busca-aluno"
          type="search"
          inputMode="search"
          autoComplete="off"
          placeholder="Nome ou e-mail"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          className="h-9 flex-1 bg-surface"
        />
        <Botao type="submit" carregando={buscando} icone={<Search className="h-4 w-4" />}>
          Buscar
        </Botao>
      </div>
    </form>
  );
}
