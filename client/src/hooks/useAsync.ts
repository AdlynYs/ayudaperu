import { DependencyList, useCallback, useEffect, useRef, useState } from "react";
import { errorMessage } from "@/lib/api";

/** Ejecuta una función async y expone data / loading / error / reload. */
export function useAsync<T>(fn: () => Promise<T>, deps: DependencyList) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const llamada = useRef(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fn, deps);

  const reload = useCallback(async () => {
    const id = ++llamada.current;
    setLoading(true);
    setError(null);
    try {
      const result = await run();
      if (id === llamada.current) setData(result);
    } catch (err) {
      if (id === llamada.current) setError(errorMessage(err));
    } finally {
      if (id === llamada.current) setLoading(false);
    }
  }, [run]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { data, setData, loading, error, reload };
}

/** Retrasa un valor (para buscadores) */
export function useDebounced<T>(value: T, ms = 350): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = window.setTimeout(() => setV(value), ms);
    return () => window.clearTimeout(t);
  }, [value, ms]);
  return v;
}
