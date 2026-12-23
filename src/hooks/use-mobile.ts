import * as React from "react"

const MOBILE_BREAKPOINT = 768
const CONSULTA = `(max-width: ${MOBILE_BREAKPOINT - 1}px)`

/** Tela menor que md (768px). No servidor, considera computador. */
export function useIsMobile() {
  return React.useSyncExternalStore(
    (avisar) => {
      const mql = window.matchMedia(CONSULTA)
      mql.addEventListener("change", avisar)
      return () => mql.removeEventListener("change", avisar)
    },
    () => window.matchMedia(CONSULTA).matches,
    () => false
  )
}
