import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AdminHeader, DataTable, FilterSelect, IconAction, Pagination, Toolbar, type Column } from "@/components/admin/AdminUI";
import { Modal } from "@/components/Modal";
import { useToast } from "@/context/ToastContext";
import { useAdminList } from "@/hooks/useAdminList";
import { api, errorMessage } from "@/lib/api";
import { formatFecha, formatFechaHora, hoyLima } from "@/lib/format";
import type { AdminInscripcion, EstadoInscripcion } from "@/types";

export default function AdminInscripciones() {
  const [params, setParams] = useSearchParams();
  const voluntariadoId = params.get("voluntariado") ?? "";
  const toast = useToast();
  const list = useAdminList<AdminInscripcion>("/admin/inscripciones", { estado: "", voluntariado_id: voluntariadoId });
  const [borrando, setBorrando] = useState<AdminInscripcion | null>(null);
  const [busy, setBusy] = useState(false);

  const filtroEvento = list.rows[0]?.voluntariado && voluntariadoId ? list.rows[0].voluntariado : null;

  const cambiarEstado = async (i: AdminInscripcion, estado: EstadoInscripcion) => {
    try {
      await api.patch(`/admin/inscripciones/${i.id}`, { estado });
      list.setRows((rows) => rows.map((x) => (x.id === i.id ? { ...x, estado } : x)));
      toast(estado === "asistio" ? "Asistencia registrada: el voluntario recibirá su certificado." : "Inscripción actualizada.");
    } catch (err) {
      toast(errorMessage(err));
      void list.reload();
    }
  };

  const eliminar = async () => {
    if (!borrando) return;
    setBusy(true);
    try {
      await api.delete(`/admin/inscripciones/${borrando.id}`);
      toast("Inscripción eliminada.");
      setBorrando(null);
      void list.reload();
    } catch (err) {
      toast(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const quitarFiltroEvento = () => {
    params.delete("voluntariado");
    setParams(params, { replace: true });
    list.setFilter("voluntariado_id", "");
  };

  const columns: Column<AdminInscripcion>[] = [
    {
      header: "Voluntario",
      cell: (i) => (
        <div className="cell-stack">
          <strong>{i.voluntario?.full_name || "—"}</strong>
          <small>
            {i.voluntario?.email} {i.voluntario?.dni ? `· DNI ${i.voluntario.dni}` : ""}
          </small>
        </div>
      ),
    },
    {
      header: "Voluntariado",
      cell: (i) =>
        i.voluntariado ? (
          <div className="cell-stack">
            <Link className="text-link" to={`/eventos/${i.voluntariado.slug}`} target="_blank">
              {i.voluntariado.titulo} {i.voluntariado.subtitulo}
            </Link>
            <small>{formatFecha(i.voluntariado.fecha)}</small>
          </div>
        ) : (
          "—"
        ),
    },
    { header: "Inscrito el", cell: (i) => <span className="nowrap">{formatFechaHora(i.created_at)}</span> },
    {
      header: "Estado",
      cell: (i) => (
        <select
          className={`filter-select compact estado-${i.estado}`}
          value={i.estado}
          onChange={(e) => cambiarEstado(i, e.target.value as EstadoInscripcion)}
          aria-label="Estado de la inscripción"
          title={
            i.voluntariado && i.voluntariado.fecha > hoyLima()
              ? "La asistencia se puede registrar desde el día del evento"
              : undefined
          }
        >
          <option value="confirmada">Confirmada</option>
          <option value="asistio" disabled={!!i.voluntariado && i.voluntariado.fecha > hoyLima() && i.estado !== "asistio"}>
            Asistió
          </option>
          <option value="cancelada">Cancelada</option>
        </select>
      ),
    },
    {
      header: "Acciones",
      className: "actions",
      cell: (i) => <IconAction icon="trash" label="Eliminar inscripción" tone="danger" onClick={() => setBorrando(i)} />,
    },
  ];

  return (
    <main className="admin-page">
      <AdminHeader
        eyebrow="Participación"
        title="Inscripciones"
        text="Registra la asistencia para que los voluntarios obtengan su certificado."
      />
      {voluntariadoId && (
        <div className="filter-chip-row">
          <span className="filter-chip">
            {filtroEvento ? `${filtroEvento.titulo} ${filtroEvento.subtitulo ?? ""}` : "Un voluntariado"}
            <button onClick={quitarFiltroEvento} aria-label="Quitar filtro">
              ✕
            </button>
          </span>
        </div>
      )}
      <Toolbar search={list.search} onSearch={list.setSearch} placeholder="Buscar por voluntario, DNI o evento">
        <FilterSelect
          label="Estado"
          value={list.filters.estado}
          onChange={(v) => list.setFilter("estado", v)}
          options={[
            ["", "Todos los estados"],
            ["confirmada", "Confirmadas"],
            ["asistio", "Asistieron"],
            ["cancelada", "Canceladas"],
          ]}
        />
      </Toolbar>
      <DataTable
        columns={columns}
        rows={list.rows}
        loading={list.loading}
        error={list.error}
        onRetry={list.reload}
        empty="Todavía no hay inscripciones con estos filtros."
      />
      <Pagination meta={list.meta} onPage={list.setPage} />

      {borrando && (
        <Modal
          danger
          title="¿Eliminar esta inscripción?"
          confirmText="Sí, eliminar"
          onConfirm={eliminar}
          onClose={() => setBorrando(null)}
          loading={busy}
        >
          <p>Se borrará el registro de forma permanente. Si solo quieres liberar el cupo, márcala como cancelada.</p>
        </Modal>
      )}
    </main>
  );
}
