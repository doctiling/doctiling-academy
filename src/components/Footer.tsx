import { Link } from "react-router";
import { pathways, productLink, site } from "../content";
import { DATA_POLICY_URL, privacy, SUPPORT_EMAIL, terms } from "../legal";
import { Logo } from "./Logo";
import { SocialLinks } from "./SocialLinks";

const link = "text-muted-ink transition-colors hover:text-ink";

export function Footer() {
  return (
    <footer className="border-t border-line/60 text-sm">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-x-8 gap-y-10 px-5 py-12 md:grid-cols-4">
        <div className="col-span-2 flex flex-col items-start gap-4 md:col-span-1">
          <div className="flex items-center gap-2.5">
            <Logo size={28} />
            <span className="font-display text-lg font-semibold">{site.name}</span>
          </div>
          <p className="text-muted-ink">Aprende IA con ejemplos reales de Doctiling.</p>
          <SocialLinks />
        </div>
        <nav aria-label="Rutas de aprendizaje" className="flex flex-col items-start gap-2.5">
          <span className="font-medium">Rutas</span>
          {pathways.map((p) => <Link key={p.id} to={`/rutas/${p.id}`} className={link}>{p.badge.name}</Link>)}
        </nav>
        <nav aria-label="Doctiling" className="flex flex-col items-start gap-2.5">
          <span className="font-medium">Doctiling</span>
          <a href={productLink("footer", "nav")} className={link}>doctiling.app</a>
          <a href={`mailto:${SUPPORT_EMAIL}`} className={link}>Contacto</a>
        </nav>
        <nav aria-label="Legal" className="flex flex-col items-start gap-2.5">
          <span className="font-medium">Legal</span>
          <Link to={terms.path} className={link}>Términos y condiciones</Link>
          <Link to={privacy.path} className={link}>Privacidad</Link>
          <Link to={`${privacy.path}#cookies`} className={link}>Cookies</Link>
          <a href={DATA_POLICY_URL} target="_blank" rel="noopener" className={link}>Tratamiento de datos</a>
        </nav>
      </div>
      <div className="border-t border-line/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-5 py-5 text-xs text-muted-ink md:flex-row md:justify-between">
          <span>© Doctiling. Todos los derechos reservados.</span>
          <span>Contamos visitas de forma anónima, sin cookies.</span>
        </div>
      </div>
    </footer>
  );
}
