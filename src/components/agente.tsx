/**
 * Agente estilizado, de costas, para a imagem de cada órgão (desenho próprio: sem brasão,
 * sem inscrição e sem foto de pessoa real). O detalhe muda conforme a carreira:
 * quepe (PM), capacete e faixas refletivas (Bombeiros), colete (PC), boné e colete (Penal, PF, PRF).
 */
const CORPO = "M18 150 C20 118 34 104 62 96 C74 92 84 88 88 80 L112 80 C116 88 126 92 138 96 C166 104 180 118 182 150 Z";
const PESCOCO = "M88 66 L112 66 L114 84 C106 88 94 88 86 84 Z";
const DETALHE = { stroke: "rgba(255,255,255,0.18)", strokeWidth: 1.5, fill: "none" };
const COR = "#0d0d14";

export function Agente({ carreira, className = "" }: { carreira: string; className?: string }) {
  const colete = carreira === "pc" || carreira === "penal" || carreira === "pf" || carreira === "prf";
  const bone = carreira === "penal" || carreira === "pf" || carreira === "prf";
  return (
    <svg aria-hidden="true" viewBox="0 0 200 150" className={className}>
      <path d={CORPO} fill={COR} />
      <path d={PESCOCO} fill={COR} />
      <ellipse cx="100" cy="46" rx="21" ry="25" fill={COR} />
      <ellipse cx="79" cy="50" rx="3.5" ry="6" fill={COR} />
      <ellipse cx="121" cy="50" rx="3.5" ry="6" fill={COR} />

      {carreira === "pm" && (
        <>
          <path d="M74 32 C76 14 124 14 126 32 C124 36 76 36 74 32 Z" fill={COR} />
          <path d="M72 33 Q100 40 128 33" {...DETALHE} />
          <path d="M50 102 L74 96 M150 102 L126 96 M100 92 L100 150" {...DETALHE} />
        </>
      )}

      {carreira === "bombeiros" && (
        <>
          <path d="M72 44 C72 14 128 14 128 44 L134 50 C120 56 80 56 66 50 Z" fill={COR} />
          <path d="M100 18 L100 46" {...DETALHE} />
          <path d="M40 116 L160 116" stroke="#F59E0B" strokeOpacity={0.5} strokeWidth={3} />
          <path d="M34 128 L166 128" stroke="#A3E635" strokeOpacity={0.6} strokeWidth={5} />
        </>
      )}

      {bone && (
        <>
          <path d="M78 36 C78 20 122 20 122 36 Z" fill={COR} />
          <path d="M78 36 L122 36" {...DETALHE} />
        </>
      )}

      {colete && (
        <>
          <path d="M56 100 L80 92 L120 92 L144 100 L148 150 L52 150 Z" fill="#191924" />
          <path d="M80 92 L84 112 M120 92 L116 112 M60 122 L140 122 M58 134 L142 134" {...DETALHE} />
          <rect x="74" y="112" width="52" height="18" rx="2" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth={1.5} />
        </>
      )}

      {carreira === "prf" && <path d="M52 142 L148 142" stroke="#F59E0B" strokeOpacity={0.55} strokeWidth={3} />}
    </svg>
  );
}
