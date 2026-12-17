import Link from "next/link";

/** Pião geométrico do Totem. */
export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24">
      <rect x="11" y="1.5" width="2" height="6" rx="1" fill="var(--fg)" />
      <path
        d="M3 11.2C3 9.1 7 7.4 12 7.4s9 1.7 9 3.8L12.9 21.3a1.1 1.1 0 0 1-1.8 0Z"
        fill="var(--accent)"
      />
      <path d="M3 11.2c0 1.5 4 2.7 9 2.7s9-1.2 9-2.7" fill="none" stroke="var(--bg)" strokeWidth="1.2" />
      <path
        d="M6.5 22.6c1.4.5 3.4.8 5.5.8s4.1-.3 5.5-.8"
        fill="none"
        stroke="var(--muted)"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2.5 text-[17px] font-bold tracking-tight">
      <LogoMark />
      Totem
    </Link>
  );
}
