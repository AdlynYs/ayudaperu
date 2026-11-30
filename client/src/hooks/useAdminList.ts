import { useCallback, useEffect, useRef, useState } from "react";
import { api, errorMessage } from "@/lib/api";
import type { PageMeta, Paginated } from "@/types";
import { useDebounced } from "./useAsync";

/**
 * Listado paginado del panel: búsqueda (con debounce), filtros y página.
 */
export function useAdminList<T>(path: string, initialFilters: Record<string, string> = {}, limit = 10) {
  const [rows, setRows] = useState<T[]>([]);
  const [meta, setMeta] = useState<PageMeta | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState<Record<string, string>>(initialFilters);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const q = useDebounced(search);
  const llamada = useRef(0);

  const reload = useCallback(async () => {
    const id = ++llamada.current;
    setLoading(true);
    setError(null);
    try {
      const r = await api.get<Paginated<T>>(path, { page, limit, q, ...filters });
      if (id !== llamada.current) return;
      // Si se borró el último registro de la página, retrocede una
      if (r.data.length === 0 && page > 1) {
        setPage(page - 1);
        return;
      }
      setRows(r.data);
      setMeta(r.meta);
    } catch (err) {
      if (id === llamada.current) setError(errorMessage(err));
    } finally {
      if (id === llamada.current) setLoading(false);
    }
  }, [path, page, limit, q, filters]);

  useEffect(() => {
    void reload();
  }, [reload]);

  // Vuelve a la página 1 al cambiar búsqueda o filtros
  useEffect(() => setPage(1), [q, filters]);

  const setFilter = useCallback((key: string, value: string) => {
    setFilters((f) => ({ ...f, [key]: value }));
  }, []);

  return { rows, setRows, meta, page, setPage, search, setSearch, filters, setFilter, loading, error, reload };
}
