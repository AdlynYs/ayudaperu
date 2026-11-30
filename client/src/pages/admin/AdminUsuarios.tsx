import { useState } from "react";
import { AdminHeader, Badge, DataTable, FilterSelect, IconAction, Pagination, Toolbar, type Column } from "@/components/admin/AdminUI";
import { Icon } from "@/components/Icon";
import { Modal } from "@/components/Modal";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { useAdminList } from "@/hooks/useAdminList";
import { api, errorMessage } from "@/lib/api";
import { formatFechaHora } from "@/lib/format";
import type { Perfil, Rol } from "@/types";

const NOMBRE_ROL: Record<Rol, string> = { voluntario: "Voluntario", organizacion: "Organización", admin: "Admin" };

export default function AdminUsuarios() {
  const { profile: yo } = useAuth();
  const toast = useToast();
  const list = useAdminList<Perfil>("/admin/usuarios", { role: "", estado: "" });
  const [confirmar, setConfirmar] = useState<Perfil | null>(null);
  const [nuevoAdmin, setNuevoAdmin] = useState<Perfil | null>(null);
  const [busy, setBusy] = useState(false);

  const actualizar = async (u: Perfil, cambios: { role?: Rol; is_active?: boolean }) => {
    try {
      const r = await api.patch<{ data: Perfil }>(`/admin/usuarios/${u.id}`, cambios);
      list.setRows((rows) => rows.map((x) => (x.id === u.id ? r.data : x)));
      toast(
        cambios.role
          ? `Rol de ${u.full_name || u.email} cambiado a ${NOMBRE_ROL[cambios.role]}.`
          : cambios.is_active
            ? "Cuenta activada."
            : "Cuenta desactivada.",
      );
    } catch (err) {
      toast(errorMessage(err));
    }
  };

  // Dar rol de admin da acceso total al panel: se pide confirmación
  const cambiarRol = (u: Perfil, role: Rol) => {
    if (role === "admin") setNuevoAdmin(u);
    else void actualizar(u, { role });
  };

  const hacerAdmin = async () => {
    if (!nuevoAdmin) return;
    setBusy(true);
    await actualizar(nuevoAdmin, { role: "admin" });
    setBusy(false);
    setNuevoAdmin(null);
  };

  const desactivar = async () => {
    if (!confirmar) return;
    setBusy(true);
    await actualizar(confirmar, { is_active: false });
    setBusy(false);
    setConfirmar(null);
  };

  const columns: Column<Perfil>[] = [
    {
      header: "Usuario",
      cell: (u) => (
        <div className="cell-media">
          <div className="avatar avatar-sm">
            {u.avatar_url ? <img src={u.avatar_url} alt="" /> : <Icon name="user" size={20} />}
          </div>
          <div>
            <strong>
              {u.full_name || "Sin nombre"} {u.id === yo?.id && <em className="tag-me">tú</em>}
            </strong>
            <small>{u.email}</small>
          </div>
        </div>
      ),
    },
    { header: "DNI", cell: (u) => u.dni ?? "—" },
    {
      header: "Rol",
      cell: (u) => (
        <select
          className="filter-select compact"
          value={u.role}
          disabled={u.id === yo?.id}
          onChange={(e) => cambiarRol(u, e.target.value as Rol)}
          aria-label={`Rol de ${u.full_name}`}
        >
          <option value="voluntario">Voluntario</option>
          <option value="organizacion">Organización</option>
          <option value="admin">Admin</option>
        </select>
      ),
    },
    { header: "Estado", cell: (u) => <Badge value={u.is_active ? "activo" : "inactivo"} /> },
    { header: "Registro", cell: (u) => <span className="nowrap">{formatFechaHora(u.created_at)}</span> },
    {
      header: "Acciones",
      className: "actions",
      cell: (u) =>
        u.id === yo?.id ? null : u.is_active ? (
          <IconAction icon="x" label="Desactivar cuenta" tone="danger" onClick={() => setConfirmar(u)} />
        ) : (
          <IconAction icon="check" label="Activar cuenta" tone="ok" onClick={() => actualizar(u, { is_active: true })} />
        ),
    },
  ];

  return (
    <main className="admin-page">
      <AdminHeader eyebrow="Comunidad" title="Usuarios" text="Busca usuarios, cambia su rol o desactiva cuentas." />
      <Toolbar search={list.search} onSearch={list.setSearch} placeholder="Buscar por nombre, correo o DNI">
        <FilterSelect
          label="Rol"
          value={list.filters.role}
          onChange={(v) => list.setFilter("role", v)}
          options={[
            ["", "Todos los roles"],
            ["voluntario", "Voluntarios"],
            ["organizacion", "Organizaciones"],
            ["admin", "Administradores"],
          ]}
        />
        <FilterSelect
          label="Estado"
          value={list.filters.estado}
          onChange={(v) => list.setFilter("estado", v)}
          options={[
            ["", "Activos e inactivos"],
            ["activo", "Activos"],
            ["inactivo", "Inactivos"],
          ]}
        />
      </Toolbar>
      <DataTable columns={columns} rows={list.rows} loading={list.loading} error={list.error} onRetry={list.reload} />
      <Pagination meta={list.meta} onPage={list.setPage} />

      {nuevoAdmin && (
        <Modal
          danger
          title="¿Dar rol de administrador?"
          confirmText="Sí, hacer admin"
          onConfirm={hacerAdmin}
          onClose={() => setNuevoAdmin(null)}
          loading={busy}
        >
          <p>
            <strong>{nuevoAdmin.full_name || nuevoAdmin.email}</strong> podrá entrar al panel, aprobar y eliminar
            voluntariados, y cambiar los roles de otros usuarios.
          </p>
        </Modal>
      )}
      {confirmar && (
        <Modal
          danger
          title="¿Desactivar esta cuenta?"
          confirmText="Sí, desactivar"
          onConfirm={desactivar}
          onClose={() => setConfirmar(null)}
          loading={busy}
        >
          <p>
            <strong>{confirmar.full_name || confirmar.email}</strong> ya no podrá iniciar sesión hasta que vuelvas a activar
            su cuenta.
          </p>
        </Modal>
      )}
    </main>
  );
}
