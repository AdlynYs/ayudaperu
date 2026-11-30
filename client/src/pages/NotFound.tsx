import { Link } from "react-router-dom";
import { Icon } from "@/components/Icon";
import { usePageTitle } from "@/hooks/usePageTitle";

export default function NotFound() {
  usePageTitle("Página no encontrada");
  return (
    <main className="empty-profile">
      <div className="empty-profile-icon">
        <Icon name="leaf" size={44} />
      </div>
      <h1>Página no encontrada</h1>
      <p>La página que buscas no existe o fue movida.</p>
      <Link className="btn btn-primary" to="/">
        Volver al inicio
      </Link>
    </main>
  );
}
