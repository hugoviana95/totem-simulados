/** Ícones de traço simples (herdam a cor do texto), usados nos botões que viram só ícone no celular. */
const props = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  className: "h-4 w-4",
};

export const IconeVoltar = () => (
  <svg {...props}>
    <path d="M15 18l-6-6 6-6" />
  </svg>
);
export const IconeAvancar = () => (
  <svg {...props}>
    <path d="M9 18l6-6-6-6" />
  </svg>
);
export const IconePainel = () => (
  <svg {...props}>
    <rect x="3" y="3" width="7" height="9" rx="1" />
    <rect x="14" y="3" width="7" height="5" rx="1" />
    <rect x="14" y="12" width="7" height="9" rx="1" />
    <rect x="3" y="16" width="7" height="5" rx="1" />
  </svg>
);
export const IconeRefazer = () => (
  <svg {...props}>
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </svg>
);
