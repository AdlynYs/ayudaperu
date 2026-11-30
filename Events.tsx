import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AppButton } from "@/components/AppButton";
import { EventCard } from "@/components/EventCard";
import { Icon } from "@/components/Icon";
import { EmptyState, ErrorState, PageLoader } from "@/components/States";
import { api, errorMessage } from "@/lib/api";
import type { Categoria, Paginated, Voluntariado } from "@/types";
import { usePageTitle } from "@/hooks/usePageTitle";

const POR_PAGINA = 6;

export default function Events() {
  usePageTitle("Próximos eventos");
  const [params, setParams] = useSearchParams();
  const categoria = params.get("categoria") ?? "";

  const [eventos, setEventos] = useState<Voluntariado[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    api
      .get<{ data: Categoria[] }>("/categorias")
      .then((r) => setCategorias(r.data))
      .catch(() => setCategorias([]));
  }, []);

  async function cargar(p: number, reemplazar: boolean) {
    const r = await api.get<Paginated<Voluntariado>>("/voluntariados", { page: p, limit: POR_PAGINA, categoria });
    setEventos((prev) => (reemplazar ? r.data : [...prev, ...r.data]));
    setTotal(r.meta.total);
    setPage(p);
  }

  useEffect(() => {
    setLoading(true);
    setError(null);
    cargar(1, true)
      .catch((err) => setError(errorMessage(err)))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [categoria, intento]);

  async function verMas() {
    setLoadingMore(true);
    try {
      await cargar(page + 1, false);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoadingMore(false);
    }
  }

  const catActual = categorias.find((c) => c.slug === categoria);
  const hayMas = eventos.length < total;

  return (
    <main className="page-shell">
      <div className="page-heading">
        <p className="eyebrow">Encuentra tu próxima causa</p>
        <h1>Próximos Eventos</h1>
        <p>
          {total > 0
            ? `${total === 1 ? "Una oportunidad" : `${total} oportunidades`} para transformar tu ciudad con acciones concretas.`
            : "Oportunidades para transformar tu ciudad con acciones concretas."}
        </p>
      </div>

      {categoria && (
        <div className="filter-chip-row">
          <span className="filter-chip">
            {catActual?.nombre ?? categoria}
            <button onClick={() => setParams({})} aria-label="Quitar filtro">
              <Icon name="close" size={16} />
            </button>
          </span>
        </div>
      )}

      {loading ? (
        <PageLoader label="Buscando eventos…" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => setIntento((n) => n + 1)} />
      ) : eventos.length === 0 ? (
        <EmptyState
          title="No hay eventos próximos por ahora."
          text="Vuelve pronto: publicamos nuevas actividades cada semana."
          action={
            categoria ? (
              <AppButton variant="outline" onClick={() => setParams({})}>
                Ver todas las causas
              </AppButton>
            ) : (
              <Link className="btn btn-outline" to="/contacto">
                Proponer un evento
              </Link>
            )
          }
        />
      ) : (
        <>
          <section className="event-grid">
            {eventos.map((event) => (
              <EventCard key={event.id} event={event} />
            ))}
          </section>
          {hayMas && (
            <div className="center-action">
              <AppButton variant="outline" onClick={verMas} loading={loadingMore}>
                Ver todos los eventos
              </AppButton>
            </div>
          )}
        </>
      )}
    </main>
  );
}
