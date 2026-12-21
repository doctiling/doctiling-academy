import { Link, NavLink, useLocation } from "react-router";
import type { ReactNode } from "react";
import { Logo } from "./Logo";
import { UserMenu } from "./UserMenu";
import { pathways, productLink, site } from "../content";

export function Layout({ children }: { children: ReactNode }) {
  // Lessons use the whole width (video + side panel): the bar spans it too, so the logo lines up with the content.
  const wide = useLocation().pathname.startsWith("/lecciones/");
  return (
    <div className="flex min-h-screen flex-col">
      <a href="#contenido" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-ink">
        Saltar al contenido
      </a>
      <header className="sticky top-0 z-40 border-b border-line/60 bg-bg/85 backdrop-blur">
        <div className={`flex h-16 items-center gap-6 px-5 ${wide ? "" : "mx-auto max-w-6xl"}`}>
          <Link to="/" className="flex items-center gap-2.5" aria-label={`${site.name}, inicio`}>
            <Logo size={32} />
            <span className="font-display text-lg font-semibold tracking-tight">
              Doctiling <span className="text-primary">Academy</span>
            </span>
          </Link>
          <nav aria-label="Rutas" className="ml-auto hidden items-center gap-1 md:flex">
            {pathways.map((p) => (
              <NavLink
                key={p.id}
                to={`/rutas/${p.id}`}
                className={({ isActive }) =>
                  `rounded-full px-3 py-1.5 text-sm transition-colors ${isActive ? "bg-pill text-ink" : "text-muted-ink hover:text-ink"}`
                }
              >
                {p.badge.name}
              </NavLink>
            ))}
          </nav>
          <div className="ml-auto md:ml-2"><UserMenu /></div>
          <a
            href={productLink("header", "nav")}
            className="rounded-full bg-primary px-4 py-2 text-sm font-medium text-primary-ink transition hover:brightness-110"
          >
            Probar Doctiling
          </a>
        </div>
      </header>
      <main id="contenido" className="flex-1">{children}</main>
      <footer className="border-t border-line/60">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-10 text-sm text-muted-ink md:flex-row md:items-center">
          <div className="flex items-center gap-2.5">
            <Logo size={20} />
            <span>{site.name} · aprende IA con ejemplos reales de Doctiling.</span>
          </div>
          <div className="flex gap-5 md:ml-auto">
            {site.youtube && <a className="hover:text-ink" href={site.youtube} rel="noopener" target="_blank">YouTube</a>}
            <a className="hover:text-ink" href={productLink("footer", "nav")}>doctiling.app</a>
          </div>
        </div>
        <p className="mx-auto max-w-6xl px-5 pb-8 text-xs text-muted-ink">
          Contamos visitas de forma anónima, sin cookies ni datos personales, para saber qué partes de las lecciones se usan.
        </p>
      </footer>
    </div>
  );
}
