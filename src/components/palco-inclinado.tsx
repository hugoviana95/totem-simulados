"use client";

import { useRef, type ReactNode } from "react";

/** Cartões do topo: inclinam levemente com o mouse (só com ponteiro fino e sem redução de movimento). */
export function PalcoInclinado({ children }: { children: ReactNode }) {
  const palco = useRef<HTMLDivElement>(null);
  const camada = useRef<HTMLDivElement>(null);
  const pode = () => typeof window !== "undefined" && matchMedia("(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)").matches;
  return (
    <div
      ref={palco}
      aria-hidden="true"
      className="relative h-[430px] [perspective:1400px] min-[960px]:h-[440px]"
      onPointerMove={(e) => {
        if (!pode() || !palco.current || !camada.current) return;
        const r = palco.current.getBoundingClientRect();
        const x = (e.clientX - r.left) / r.width - 0.5;
        const y = (e.clientY - r.top) / r.height - 0.5;
        camada.current.style.transform = `rotateY(${(x * 12).toFixed(2)}deg) rotateX(${(-y * 10).toFixed(2)}deg)`;
      }}
      onPointerLeave={() => {
        if (camada.current) camada.current.style.transform = "";
      }}
    >
      <div ref={camada} className="absolute inset-0 transition-transform duration-700 ease-(--ease-out) [transform-style:preserve-3d] motion-reduce:transition-none">
        {children}
      </div>
    </div>
  );
}
