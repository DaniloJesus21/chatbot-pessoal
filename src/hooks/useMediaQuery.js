// useMediaQuery.js — avisa o React quando uma media query muda.
// Ex.: useMediaQuery("(min-width: 1024px)") é true no desktop.

import { useSyncExternalStore } from "react";

export function useMediaQuery(consulta) {
  return useSyncExternalStore(
    (avisar) => {
      const lista = window.matchMedia(consulta);
      lista.addEventListener("change", avisar);
      return () => lista.removeEventListener("change", avisar);
    },
    () => window.matchMedia(consulta).matches,
  );
}
