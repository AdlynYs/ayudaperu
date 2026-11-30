import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer className="site-footer">
      <Link className="brand" to="/">
        AyudaPerú
      </Link>
      <p>Conectamos personas con causas que transforman el Perú.</p>
      <Link to="/contacto">Contáctanos</Link>
    </footer>
  );
}
