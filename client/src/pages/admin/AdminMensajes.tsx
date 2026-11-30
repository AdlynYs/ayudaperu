import { useState } from "react";
import { AdminHeader, Badge, FilterSelect, IconAction, Pagination, Toolbar } from "@/components/admin/AdminUI";
import { Icon } from "@/components/Icon";
import { Modal } from "@/components/Modal";
import { EmptyState, ErrorState, PageLoader } from "@/components/States";
import { useToast } from "@/context/ToastContext";
import { useAdminList } from "@/hooks/useAdminList";
import { api, errorMessage } from "@/lib/api";
import { formatFechaHora } from "@/lib/format";
import type { MensajeContacto } from "@/types";

export default function AdminMensajes() {
  const toast = useToast();
  const list = useAdminList<MensajeContacto>("/admin/mensajes", { leido: "" });
  const [borrando, setBorrando] = useState<MensajeContacto | null>(null);
  const [busy, setBusy] = useState(false);

  const marcar = async (m: MensajeContacto, leido: boolean) => {
    try {
      await api.patch(`/admin/mensajes/${m.id}`, { leido });
      list.setRows((rows) => rows.map((x) => (x.id === m.id ? { ...x, leido } : x)));
    } catch (err) {
      toast(errorMessage(err));
    }
  };

  const eliminar = async () => {
    if (!borrando) return;
    setBusy(true);
    try {
      await api.delete(`/admin/mensajes/${borrando.id}`);
      toast("Mensaje eliminado.");
      setBorrando(null);
      void list.reload();
    } catch (err) {
      toast(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="admin-page">
      <AdminHeader eyebrow="Bandeja" title="Mensajes de contacto" text="Mensajes enviados desde el formulario de Contacto." />
      <Toolbar search={list.search} onSearch={list.setSearch} placeholder="Buscar por nombre, correo o texto">
        <FilterSelect
          label="Leídos"
          value={list.filters.leido}
          onChange={(v) => list.setFilter("leido", v)}
          options={[
            ["", "Todos"],
            ["no", "No leídos"],
            ["si", "Leídos"],
          ]}
        />
      </Toolbar>

      {list.error ? (
        <ErrorState message={list.error} onRetry={list.reload} />
      ) : list.loading && list.rows.length === 0 ? (
        <PageLoader />
      ) : list.rows.length === 0 ? (
        <EmptyState icon="inbox" title="No hay mensajes." text="Cuando alguien escriba desde la página de Contacto, aparecerá aquí." />
      ) : (
        <ul className="message-list">
          {list.rows.map((m) => (
            <li key={m.id} className={m.leido ? "" : "unread"}>
              <header>
                <div>
                  <strong>{m.nombre}</strong>
                  <a href={`mailto:${m.email}?subject=${encodeURIComponent("Re: tu mensaje a AyudaPerú")}`}>{m.email}</a>
                </div>
                <div className="row-actions">
                  <Badge value={m.leido ? "leído" : "no leído"} />
                  <small className="nowrap">{formatFechaHora(m.created_at)}</small>
                  <IconAction
                    icon={m.leido ? "mail" : "check"}
                    label={m.leido ? "Marcar como no leído" : "Marcar como leído"}
                    onClick={() => marcar(m, !m.leido)}
                  />
                  <IconAction icon="trash" label="Eliminar" tone="danger" onClick={() => setBorrando(m)} />
                </div>
              </header>
              <p>{m.mensaje}</p>
              <a className="text-link reply" href={`mailto:${m.email}?subject=${encodeURIComponent("Re: tu mensaje a AyudaPerú")}`} onClick={() => !m.leido && marcar(m, true)}>
                <Icon name="mail" size={16} /> Responder por correo
              </a>
            </li>
          ))}
        </ul>
      )}
      <Pagination meta={list.meta} onPage={list.setPage} />

      {borrando && (
        <Modal danger title="¿Eliminar este mensaje?" confirmText="Sí, eliminar" onConfirm={eliminar} onClose={() => setBorrando(null)} loading={busy}>
          <p>El mensaje de {borrando.nombre} se borrará de forma permanente.</p>
        </Modal>
      )}
    </main>
  );
}
