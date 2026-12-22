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
export const IconeResultado = () => (
  <svg {...props}>
    <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
  </svg>
);
export const IconeComecar = () => (
  <svg {...props}>
    <path d="M7 4l12 8-12 8z" />
  </svg>
);
export const IconeComprar = () => (
  <svg {...props}>
    <circle cx="9" cy="20" r="1.5" />
    <circle cx="18" cy="20" r="1.5" />
    <path d="M2 3h3l2.7 12.4a1 1 0 0 0 1 .8h9.6a1 1 0 0 0 1-.8L21 7H6" />
  </svg>
);
export const IconeBaixar = () => (
  <svg {...props}>
    <path d="M12 3v12M7 10l5 5 5-5M4 21h16" />
  </svg>
);
