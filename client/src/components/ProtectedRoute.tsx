import type { ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import type { Rol } from "@/types";
import { PageLoader } from "./States";

/** Protege una ruta: exige sesión y (opcional) uno de los roles indicados. */
export function ProtectedRoute({ children, roles }: { children: ReactNode; roles?: Rol[] }) {
  const { session, profile, loading } = useAuth();
  const location = useLocation();

  if (loading || (session && !profile && roles)) return <PageLoader />;
  if (!session) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (roles && (!profile || !roles.includes(profile.role))) return <Navigate to="/" replace />;
  return <>{children}</>;
}
