import { Link } from "react-router";
import { HeroPreview } from "../components/HeroPreview";
import { PathwayCard } from "../components/PathwayCard";
import { formatMinutes, pathways, productLink, site, totalLessons, totalMinutes } from "../content";

const STEPS = [
  { n: "01", title: "Elige una ruta", text: "Cuatro rutas, de los fundamentos a los agentes. El mapa te dice por dónde seguir." },
  { n: "02", title: "Mira, lee y repasa", text: "Video corto, conceptos clave y una pregunta para comprobar que quedó claro." },
  { n: "03", title: "Gana la insignia", text: "Mira cada tutorial y la lección se marca sola; completa la ruta y gana tu insignia." },
];

export function Home() {
  const first = pathways[0];
  return (
    <>
      <section className="glow-bg">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-20 md:grid-cols-[1.25fr_1fr] md:pt-24">
          <div>
          <span className="inline-block rounded-full bg-pill px-3 py-1 text-xs font-medium uppercase tracking-wider text-primary">
            Gratis · IA aplicada a documentos
          </span>
          <h1 className="mt-6 max-w-3xl font-display text-4xl font-semibold leading-[1.08] tracking-tight md:text-[3.6rem]">
            Aprende IA viendo cómo funciona <span className="text-primary">por dentro</span>.
          </h1>
          <p className="mt-6 max-w-2xl text-lg text-muted-ink">{site.tagline} Cada lección termina con «Así lo hace Doctiling».</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link to={`/rutas/${first.id}`} className="rounded-full bg-primary px-6 py-3 font-medium text-primary-ink transition hover:brightness-110">
              Empieza por {first.badge.name}
            </Link>
            <a href="#rutas" className="rounded-full border border-line px-6 py-3 font-medium text-ink transition hover:border-primary">Ver las rutas</a>
          </div>
          <dl className="mt-12 flex flex-wrap gap-x-7 gap-y-3 text-sm">
            {[[`${pathways.length}`, "rutas"], [`${totalLessons}`, "lecciones"], [formatMinutes(totalMinutes), "de contenido"], ["0", "tarjetas de crédito"]].map(([v, k]) => (
              <div key={k}>
                <dt className="sr-only">{k}</dt>
                <dd><span className="font-display text-3xl font-semibold text-ink">{v}</span> <span className="text-muted-ink">{k}</span></dd>
              </div>
            ))}
          </dl>
          </div>
          <HeroPreview />
        </div>
      </section>

      <section id="rutas" className="mx-auto max-w-6xl scroll-mt-20 px-5 py-16">
        <h2 className="font-display text-3xl font-semibold">Rutas de aprendizaje</h2>
        <p className="mt-2 text-muted-ink">Síguelas en orden o salta a lo que necesitas: ninguna lección está bloqueada.</p>
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {pathways.map((p) => <PathwayCard key={p.id} pathway={p} />)}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-16">
        <h2 className="font-display text-3xl font-semibold">Cómo funciona</h2>
        <ol className="mt-8 grid gap-5 md:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.n} className="rounded-2xl border border-line p-6">
              <span className="font-display text-2xl text-primary">{s.n}</span>
              <h3 className="mt-3 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm text-muted-ink">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-6xl px-5 pb-20">
        <div className="glow-bg rounded-3xl border border-line p-8 md:p-12">
          <h2 className="max-w-2xl font-display text-3xl font-semibold">La teoría, con un producto real abierto sobre la mesa.</h2>
          <p className="mt-4 max-w-2xl text-muted-ink">
            Doctiling es un estudio de IA para documentos: respuestas que citan el párrafo exacto, agentes que hacen el trámite y control de qué
            llega a una IA externa. En la academia te mostramos cómo está hecho.
          </p>
          <a href={productLink("home", "cta")} className="mt-6 inline-block rounded-full bg-primary px-6 py-3 font-medium text-primary-ink transition hover:brightness-110">
            Pruébalo gratis, sin tarjeta
          </a>
        </div>
      </section>
    </>
  );
}
