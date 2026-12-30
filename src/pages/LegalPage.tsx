import { Link } from "react-router";
import { DATA_POLICY_URL, LEGAL_REVIEWED, LEGAL_UPDATED, legalDocs, type LegalDoc } from "../legal";

const updated = new Date(`${LEGAL_UPDATED}T00:00:00Z`).toLocaleDateString("es", { dateStyle: "long", timeZone: "UTC" });

const EMAIL = /([a-z]+@doctiling\.app)/;
const withEmails = (text: string) =>
  text.split(EMAIL).map((part, i) => i % 2 ? <a key={i} href={`mailto:${part}`} className="text-primary underline underline-offset-4">{part}</a> : part);

export function LegalPage({ doc }: { doc: LegalDoc }) {
  const other = legalDocs.find((d) => d !== doc)!;
  return (
    <article className="mx-auto max-w-3xl px-5 py-12">
      <h1 className="font-display text-4xl font-semibold">{doc.title}</h1>
      <p className="mt-3 text-muted-ink">{doc.description}</p>
      <p className="mt-3 text-sm text-muted-ink">
        Última actualización: {updated}{!LEGAL_REVIEWED && " · Borrador, revisión jurídica pendiente"}
      </p>
      {doc.sections.map((s) => (
        <section key={s.id} id={s.id} className="mt-10 scroll-mt-24">
          <h2 className="font-display text-2xl font-semibold">{s.title}</h2>
          {s.body.map((t) => <p key={t} className="mt-3 leading-relaxed">{withEmails(t)}</p>)}
          {s.list && (
            <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed marker:text-primary">
              {s.list.map((t) => <li key={t}>{t}</li>)}
            </ul>
          )}
        </section>
      ))}
      <p className="mt-12 flex flex-wrap gap-x-6 gap-y-3 border-t border-line/60 pt-6 text-sm">
        <Link to={other.path} className="text-primary underline underline-offset-4">{other.title}</Link>
        <a href={DATA_POLICY_URL} target="_blank" rel="noopener" className="text-primary underline underline-offset-4">Política de tratamiento de datos de Doctiling</a>
      </p>
    </article>
  );
}
