import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { Icon, type IconKey } from "@/components/Icon";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { usePageTitle } from "@/hooks/usePageTitle";

const NAV: [string, string, IconKey][] = [
  ["/admin", "Resumen", "grid"],
  ["/admin/voluntariados", "Voluntariados", "calendar"],
  ["/admin/inscripciones", "Inscripciones", "clipboard"],
  ["/admin/usuarios", "Usuarios", "users"],
  ["/admin/organizaciones", "Organizaciones", "building"],
  ["/admin/mensajes", "Mensajes", "inbox"],
];

export default function AdminLayout() {
  usePageTitle("Panel de administración");
  const { profile, signOut } = useAuth();
  const navigate = useNavigate();
  const toast = useToast();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  const logout = async () => {
    await signOut();
    toast("Sesión cerrada correctamente.");
    navigate("/login");
  };

  return (
    <div className="admin-shell">
      <aside className={`admin-sidebar ${open ? "open" : ""}`}>
        <div className="admin-brand">
          <Link className="brand" to="/">
            AyudaPerú
          </Link>
          <span>Panel de administración</span>
        </div>
        <nav className="admin-nav">
          {NAV.map(([to, label, icon]) => (
            <NavLink key={to} to={to} end={to === "/admin"} className={({ isActive }) => (isActive ? "active" : "")}>
              <Icon name={icon} size={20} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="admin-user">
          <div className="avatar avatar-sm">
            {profile?.avatar_url ? <img src={profile.avatar_url} alt="" /> : <Icon name="user" size={22} />}
          </div>
          <div>
            <strong>{profile?.full_name}</strong>
            <small>{profile?.email}</small>
          </div>
        </div>
        <div className="admin-foot">
          <Link to="/">
            <Icon name="external" size={18} /> Ver sitio
          </Link>
          <button onClick={logout}>
            <Icon name="logout" size={18} /> Cerrar sesión
          </button>
        </div>
      </aside>
      {open && <div className="admin-overlay" onClick={() => setOpen(false)} />}
      <div className="admin-main">
        <div className="admin-topbar">
          <button className="mobile-menu" onClick={() => setOpen(!open)} aria-label="Abrir menú del panel">
            <Icon name={open ? "close" : "menu"} />
          </button>
          <Link className="brand" to="/admin">
            AyudaPerú
          </Link>
        </div>
        <Outlet />
      </div>
    </div>
  );
}
