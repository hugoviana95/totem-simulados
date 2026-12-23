"use client";

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/shadcn/select";
import { cn } from "@/lib/utils";

/** O Select do shadcn não aceita valor vazio: "" vira este marcador por dentro. */
const VAZIO = "__vazio__";

/** Lista de escolha do site (Select do shadcn) com a mesma API de um select simples. */
export function Seletor({
  value,
  onChange,
  opcoes,
  rotulo,
  disabled,
  className,
  id,
}: {
  value: string;
  onChange: (v: string) => void;
  opcoes: { valor: string; rotulo: string }[];
  /** Nome acessível. */
  rotulo: string;
  disabled?: boolean;
  className?: string;
  id?: string;
}) {
  return (
    <Select value={value === "" ? VAZIO : value} onValueChange={(v) => onChange(v === VAZIO ? "" : v)} disabled={disabled}>
      <SelectTrigger id={id} aria-label={rotulo} className={cn("h-11 w-full border-line bg-surface text-base text-fg", className)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="border-line">
        {opcoes.map((o) => (
          <SelectItem key={o.valor || VAZIO} value={o.valor || VAZIO}>
            {o.rotulo}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
