import { useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { AppButton } from "./AppButton";
import { Icon } from "./Icon";

const LINKS = [
  ["/", "Inicio"],
  ["/eventos", "Eventos"],
  ["/causas", "Causas"],
  ["/sobre-nosotros", "Sobre nosotros"],
  ["/contacto", "Contacto"],
] as const;

export function Header() {
  const [open, setOpen] = useState(false);
  const { session, profile, isAdmin } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className="site-header">
      <Link className="brand" to="/">
        AyudaPerú
      </Link>
      <button className="mobile-menu" onClick={() => setOpen(!open)} aria-label="Abrir menú" aria-expanded={open}>
        <Icon name={open ? "close" : "menu"} />
      </button>
      <nav className={open ? "nav open" : "nav"}>
        {LINKS.map(([to, label]) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) => (isActive || (to === "/eventos" && pathname.startsWith("/eventos")) ? "active" : "")}
          >
            {label}
          </NavLink>
        ))}
        {isAdmin && (
          <NavLink to="/admin" className="admin-link">
            Panel
          </NavLink>
        )}
        {session ? (
          <Link className="profile-link" to="/perfil" aria-label="Ver perfil" title={profile?.full_name}>
            {profile?.avatar_url ? <img src={profile.avatar_url} alt="" /> : <Icon name="user" size={26} />}
          </Link>
        ) : (
          <div className="auth-links">
            <AppButton variant="outline" onClick={() => navigate("/login")}>
              Iniciar Sesión
            </AppButton>
            <AppButton variant="outline" onClick={() => navigate("/registro")}>
              Regístrate
            </AppButton>
          </div>
        )}
      </nav>
    </header>
  );
}
