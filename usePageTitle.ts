import { useEffect } from "react";

export const TITULO_SITIO = "AyudaPerú · Voluntariado que deja huella";

/**
 * Cambia el título de la pestaña del navegador: "Eventos · AyudaPerú".
 * Sin título (null) usa el título general del sitio; con undefined no cambia nada
 * (útil mientras una página todavía está cargando).
 */
export function usePageTitle(titulo: string | null | undefined) {
  useEffect(() => {
    if (titulo === undefined) return;
    document.title = titulo ? `${titulo} · AyudaPerú` : TITULO_SITIO;
  }, [titulo]);
}
