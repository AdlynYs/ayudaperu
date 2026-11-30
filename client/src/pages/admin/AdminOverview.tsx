import { Link } from "react-router-dom";
import { AdminHeader, BarChart, HBarChart, StatCard } from "@/components/admin/AdminUI";
import { Icon } from "@/components/Icon";
import { ErrorState, PageLoader } from "@/components/States";
import { useAuth } from "@/context/AuthContext";
import { useAsync } from "@/hooks/useAsync";
import { api } from "@/lib/api";
import { formatFecha, primerNombre } from "@/lib/format";
import type { AdminStats } from "@/types";

export default function AdminOverview() {
  const { profile } = useAuth();
  const { data, loading, error, reload } = useAsync(
    () => api.get<{ data: AdminStats }>("/admin/stats").then((r) => r.data),
    [],
  );

  return (
    <main className="admin-page">
      <AdminHeader
        eyebrow="Resumen general"
        title={`Hola, ${primerNombre(profile?.full_name ?? "")}`}
        text="Así va la comunidad de AyudaPerú."
        action={
          <Link className="btn btn-primary" to="/admin/voluntariados?nuevo=1">
            <Icon name="plus" size={19} /> Nuevo voluntariado
          </Link>
        }
      />

      {loading && !data ? (
        <PageLoader />
      ) : error || !data ? (
        <ErrorState message={error ?? "Sin datos"} onRetry={reload} />
      ) : (
        <>
          <section className="stats-grid">
            <StatCard icon="users" label="Voluntarios" value={data.totales.voluntarios} />
            <StatCard icon="building" label="Organizaciones" value={data.totales.organizaciones} />
            <StatCard
              icon="calendar"
              label="Voluntariados activos"
              value={data.totales.voluntariadosActivos}
              hint={data.totales.pendientes ? `${data.totales.pendientes} por aprobar` : undefined}
            />
            <StatCard icon="clipboard" label="Inscripciones" value={data.totales.inscripciones} />
          </section>

          {(data.totales.pendientes > 0 || data.totales.mensajesNoLeidos > 0) && (
            <section className="admin-alerts">
              {data.totales.pendientes > 0 && (
                <Link to="/admin/voluntariados?estado=pendiente">
                  <Icon name="calendar" size={20} />
                  {data.totales.pendientes === 1
                    ? "1 voluntariado espera aprobación"
                    : `${data.totales.pendientes} voluntariados esperan aprobación`}
                  <Icon name="arrow" size={18} />
                </Link>
              )}
              {data.totales.mensajesNoLeidos > 0 && (
                <Link to="/admin/mensajes">
                  <Icon name="inbox" size={20} />
                  {data.totales.mensajesNoLeidos === 1
                    ? "1 mensaje de contacto sin leer"
                    : `${data.totales.mensajesNoLeidos} mensajes de contacto sin leer`}
                  <Icon name="arrow" size={18} />
                </Link>
              )}
            </section>
          )}

          <section className="charts-grid">
            <article className="panel">
              <h2>Inscripciones por mes</h2>
              <p className="panel-sub">Últimos 6 meses</p>
              <BarChart
                label="Inscripciones por mes"
                data={data.inscripcionesPorMes.map((m) => ({ label: m.mes, value: m.total }))}
              />
            </article>
            <article className="panel">
              <h2>Voluntariados por categoría</h2>
              <p className="panel-sub">Publicados y por aprobar</p>
              <HBarChart
                label="Voluntariados por categoría"
                data={data.voluntariadosPorCategoria.map((c) => ({ label: c.categoria, value: c.total }))}
              />
            </article>
          </section>

          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>Próximos voluntariados</h2>
                <p className="panel-sub">Ocupación de cupos</p>
              </div>
              <Link className="text-link" to="/admin/voluntariados">
                Ver todos
              </Link>
            </div>
            {data.proximos.length === 0 ? (
              <p className="panel-sub">No hay voluntariados próximos publicados.</p>
            ) : (
              <ul className="upcoming-list">
                {data.proximos.map((v) => {
                  const pct = Math.round((v.inscritos / v.cupos) * 100);
                  return (
                    <li key={v.id}>
                      <div>
                        <strong>
                          {v.titulo} {v.subtitulo}
                        </strong>
                        <small>{formatFecha(v.fecha)}</small>
                      </div>
                      <div className="occupancy">
                        <div className="hbar-track">
                          <div className="hbar-fill" style={{ width: `${Math.min(100, pct)}%` }} />
                        </div>
                        <span>
                          {v.inscritos} / {v.cupos}
                        </span>
                      </div>
                      <Link className="icon-action" to={`/admin/inscripciones?voluntariado=${v.id}`} title="Ver inscritos" aria-label="Ver inscritos">
                        <Icon name="users" size={18} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </>
      )}
    </main>
  );
}
