import { ChangeEvent, FormEvent, useState } from "react";
import {
  AdminHeader,
  Badge,
  DataTable,
  Dialog,
  FilterSelect,
  IconAction,
  Pagination,
  Toolbar,
  type Column,
} from "@/components/admin/AdminUI";
import { AppButton } from "@/components/AppButton";
import { Icon } from "@/components/Icon";
import { Modal } from "@/components/Modal";
import { useToast } from "@/context/ToastContext";
import { useAdminList } from "@/hooks/useAdminList";
import { api, errorMessage } from "@/lib/api";
import type { AdminOrganizacion } from "@/types";

export default function AdminOrganizaciones() {
  const toast = useToast();
  const list = useAdminList<AdminOrganizacion>("/admin/organizaciones", { verificada: "" });
  const [editando, setEditando] = useState<AdminOrganizacion | "nueva" | null>(null);
  const [borrando, setBorrando] = useState<AdminOrganizacion | null>(null);
  const [busy, setBusy] = useState(false);

  const verificar = async (o: AdminOrganizacion) => {
    try {
      await api.patch(`/admin/organizaciones/${o.id}/verificar`, { is_verified: !o.is_verified });
      list.setRows((rows) => rows.map((x) => (x.id === o.id ? { ...x, is_verified: !o.is_verified } : x)));
      toast(o.is_verified ? "Verificación retirada." : "Organización verificada.");
    } catch (err) {
      toast(errorMessage(err));
    }
  };

  const eliminar = async () => {
    if (!borrando) return;
    setBusy(true);
    try {
      await api.delete(`/organizaciones/${borrando.id}`);
      toast("Organización eliminada.");
      setBorrando(null);
      void list.reload();
    } catch (err) {
      toast(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const columns: Column<AdminOrganizacion>[] = [
    {
      header: "Organización",
      cell: (o) => (
        <div className="cell-media">
          <div className="avatar avatar-sm">
            {o.logo_url ? <img src={o.logo_url} alt="" /> : <Icon name="building" size={20} />}
          </div>
          <div>
            <strong>{o.nombre}</strong>
            <small>{o.descripcion || "Sin descripción"}</small>
          </div>
        </div>
      ),
    },
    {
      header: "Contacto",
      cell: (o) => (
        <div className="cell-stack">
          <span>{o.email ?? "—"}</span>
          <small>{o.telefono ?? ""}</small>
        </div>
      ),
    },
    { header: "Responsable", cell: (o) => o.owner?.full_name ?? "—" },
    { header: "Voluntariados", cell: (o) => o.voluntariados?.[0]?.count ?? 0 },
    { header: "Estado", cell: (o) => <Badge value={o.is_verified ? "verificada" : "sin verificar"} /> },
    {
      header: "Acciones",
      className: "actions",
      cell: (o) => (
        <div className="row-actions">
          <IconAction
            icon={o.is_verified ? "x" : "check"}
            label={o.is_verified ? "Quitar verificación" : "Verificar"}
            tone={o.is_verified ? "default" : "ok"}
            onClick={() => verificar(o)}
          />
          <IconAction icon="edit" label="Editar" onClick={() => setEditando(o)} />
          <IconAction icon="trash" label="Eliminar" tone="danger" onClick={() => setBorrando(o)} />
        </div>
      ),
    },
  ];

  return (
    <main className="admin-page">
      <AdminHeader
        eyebrow="Aliados"
        title="Organizaciones"
        text="Organizaciones que publican voluntariados en la plataforma."
        action={
          <AppButton onClick={() => setEditando("nueva")}>
            <Icon name="plus" size={19} /> Nueva organización
          </AppButton>
        }
      />
      <Toolbar search={list.search} onSearch={list.setSearch} placeholder="Buscar por nombre o correo">
        <FilterSelect
          label="Verificación"
          value={list.filters.verificada}
          onChange={(v) => list.setFilter("verificada", v)}
          options={[
            ["", "Todas"],
            ["si", "Verificadas"],
            ["no", "Sin verificar"],
          ]}
        />
      </Toolbar>
      <DataTable columns={columns} rows={list.rows} loading={list.loading} error={list.error} onRetry={list.reload} />
      <Pagination meta={list.meta} onPage={list.setPage} />

      {editando && (
        <OrganizacionForm
          inicial={editando === "nueva" ? null : editando}
          onClose={() => setEditando(null)}
          onSaved={() => {
            toast(editando === "nueva" ? "Organización creada." : "Cambios guardados.");
            setEditando(null);
            void list.reload();
          }}
        />
      )}
      {borrando && (
        <Modal
          danger
          title="¿Eliminar esta organización?"
          confirmText="Sí, eliminar"
          onConfirm={eliminar}
          onClose={() => setBorrando(null)}
          loading={busy}
        >
          <p>
            Se eliminará <strong>{borrando.nombre}</strong>. Sus voluntariados se conservarán, pero quedarán sin organización.
          </p>
        </Modal>
      )}
    </main>
  );
}

function OrganizacionForm({
  inicial,
  onClose,
  onSaved,
}: {
  inicial: AdminOrganizacion | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [f, setF] = useState({
    nombre: inicial?.nombre ?? "",
    descripcion: inicial?.descripcion ?? "",
    email: inicial?.email ?? "",
    telefono: inicial?.telefono ?? "",
    logo_url: inicial?.logo_url ?? "",
    is_verified: inicial?.is_verified ?? true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = (k: "nombre" | "descripcion" | "email" | "telefono" | "logo_url") => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setF((p) => ({ ...p, [k]: e.target.value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    const body = { ...f, email: f.email || null, telefono: f.telefono || null, logo_url: f.logo_url || null };
    try {
      if (inicial) await api.put(`/organizaciones/${inicial.id}`, body);
      else await api.post("/organizaciones", body);
      onSaved();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      title={inicial ? "Editar organización" : "Nueva organización"}
      onClose={onClose}
      footer={
        <>
          <AppButton variant="ghost" onClick={onClose} disabled={saving}>
            Cancelar
          </AppButton>
          <AppButton type="submit" form="org-form" loading={saving}>
            Guardar
          </AppButton>
        </>
      }
    >
      <form id="org-form" className="admin-form" onSubmit={submit}>
        <div className="form-grid">
          <label className="field span-2">
            <span>Nombre</span>
            <input value={f.nombre} onChange={set("nombre")} required minLength={2} maxLength={120} />
          </label>
          <label className="field span-2">
            <span>Descripción</span>
            <textarea value={f.descripcion} onChange={set("descripcion")} maxLength={1000} rows={3} />
          </label>
          <label className="field">
            <span>Correo</span>
            <input type="email" value={f.email} onChange={set("email")} />
          </label>
          <label className="field">
            <span>Teléfono</span>
            <input value={f.telefono} onChange={set("telefono")} maxLength={30} />
          </label>
          <label className="field span-2">
            <span>Logo (URL, opcional)</span>
            <input value={f.logo_url} onChange={set("logo_url")} placeholder="https://…" />
          </label>
          <label className="check-field span-2">
            <input type="checkbox" checked={f.is_verified} onChange={(e) => setF((p) => ({ ...p, is_verified: e.target.checked }))} />
            Organización verificada
          </label>
        </div>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </form>
    </Dialog>
  );
}
