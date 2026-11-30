import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { AdminHeader, Badge, DataTable, FilterSelect, IconAction, Pagination, Toolbar, type Column } from "@/components/admin/AdminUI";
import { AppButton } from "@/components/AppButton";
import { IMAGEN_POR_DEFECTO } from "@/components/EventCard";
import { Icon } from "@/components/Icon";
import { Modal } from "@/components/Modal";
import { useToast } from "@/context/ToastContext";
import { useAdminList } from "@/hooks/useAdminList";
import { api, errorMessage } from "@/lib/api";
import { formatFecha, formatHora } from "@/lib/format";
import type { Categoria, EstadoVoluntariado, Voluntariado } from "@/types";
import { VoluntariadoForm } from "./VoluntariadoForm";

export default function AdminVoluntariados() {
  const [params, setParams] = useSearchParams();
  const toast = useToast();
  const list = useAdminList<Voluntariado>("/admin/voluntariados", {
    estado: params.get("estado") ?? "",
    categoria: "",
  });
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [editando, setEditando] = useState<Voluntariado | "nuevo" | null>(params.get("nuevo") ? "nuevo" : null);
  const [borrando, setBorrando] = useState<Voluntariado | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get<{ data: Categoria[] }>("/categorias").then((r) => setCategorias(r.data)).catch(() => undefined);
  }, []);

  const cerrarForm = () => {
    setEditando(null);
    if (params.get("nuevo")) {
      params.delete("nuevo");
      setParams(params, { replace: true });
    }
  };

  const cambiarEstado = async (v: Voluntariado, estado: EstadoVoluntariado) => {
    try {
      await api.patch(`/voluntariados/${v.id}/estado`, { estado });
      toast(estado === "aprobado" ? "Voluntariado aprobado y publicado." : `Voluntariado marcado como ${estado}.`);
      void list.reload();
    } catch (err) {
      toast(errorMessage(err));
    }
  };

  const eliminar = async () => {
    if (!borrando) return;
    setBusy(true);
    try {
      await api.delete(`/voluntariados/${borrando.id}`);
      toast("Voluntariado eliminado.");
      setBorrando(null);
      void list.reload();
    } catch (err) {
      toast(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const columns: Column<Voluntariado>[] = [
    {
      header: "Voluntariado",
      cell: (v) => (
        <div className="cell-media">
          <img src={v.imagen_url || IMAGEN_POR_DEFECTO} alt="" />
          <div>
            <strong>
              {v.titulo} {v.subtitulo}
            </strong>
            <small>
              {v.lugar} · {v.organizacion?.nombre ?? "Ayuda Perú"}
            </small>
          </div>
        </div>
      ),
    },
    { header: "Fecha", cell: (v) => <span className="nowrap">{formatFecha(v.fecha)} · {formatHora(v.hora)}</span> },
    { header: "Categoría", cell: (v) => v.categoria?.nombre ?? "—" },
    {
      header: "Cupos",
      cell: (v) => (
        <Link className="text-link nowrap" to={`/admin/inscripciones?voluntariado=${v.id}`}>
          {v.inscritos} / {v.cupos}
        </Link>
      ),
    },
    { header: "Estado", cell: (v) => <Badge value={v.estado} /> },
    {
      header: "Acciones",
      className: "actions",
      cell: (v) => (
        <div className="row-actions">
          {v.estado === "pendiente" && (
            <>
              <IconAction icon="check" label="Aprobar" tone="ok" onClick={() => cambiarEstado(v, "aprobado")} />
              <IconAction icon="x" label="Rechazar" tone="danger" onClick={() => cambiarEstado(v, "rechazado")} />
            </>
          )}
          {v.estado === "aprobado" && (
            <IconAction icon="award" label="Marcar como finalizado" onClick={() => cambiarEstado(v, "finalizado")} />
          )}
          <IconAction icon="edit" label="Editar" onClick={() => setEditando(v)} />
          <IconAction icon="trash" label="Eliminar" tone="danger" onClick={() => setBorrando(v)} />
        </div>
      ),
    },
  ];

  return (
    <main className="admin-page">
      <AdminHeader
        eyebrow="Gestión"
        title="Voluntariados"
        text="Crea, edita, aprueba o rechaza las actividades publicadas."
        action={
          <AppButton onClick={() => setEditando("nuevo")}>
            <Icon name="plus" size={19} /> Nuevo voluntariado
          </AppButton>
        }
      />
      <Toolbar search={list.search} onSearch={list.setSearch} placeholder="Buscar por título o lugar">
        <FilterSelect
          label="Estado"
          value={list.filters.estado}
          onChange={(v) => list.setFilter("estado", v)}
          options={[
            ["", "Todos los estados"],
            ["pendiente", "Pendientes"],
            ["aprobado", "Aprobados"],
            ["rechazado", "Rechazados"],
            ["finalizado", "Finalizados"],
          ]}
        />
        <FilterSelect
          label="Categoría"
          value={list.filters.categoria}
          onChange={(v) => list.setFilter("categoria", v)}
          options={[["", "Todas las categorías"], ...categorias.map((c) => [String(c.id), c.nombre] as [string, string])]}
        />
      </Toolbar>
      <DataTable columns={columns} rows={list.rows} loading={list.loading} error={list.error} onRetry={list.reload} />
      <Pagination meta={list.meta} onPage={list.setPage} />

      {editando && (
        <VoluntariadoForm
          inicial={editando === "nuevo" ? null : editando}
          onClose={cerrarForm}
          onSaved={() => {
            toast(editando === "nuevo" ? "Voluntariado creado." : "Cambios guardados.");
            cerrarForm();
            void list.reload();
          }}
        />
      )}
      {borrando && (
        <Modal
          danger
          title="¿Eliminar este voluntariado?"
          confirmText="Sí, eliminar"
          onConfirm={eliminar}
          onClose={() => setBorrando(null)}
          loading={busy}
        >
          <p>
            Se eliminará <strong>{borrando.titulo}</strong> y sus {borrando.inscritos} inscripciones. Esta acción no se puede
            deshacer.
          </p>
        </Modal>
      )}
    </main>
  );
}
