import { getLesson, getPathway, lessonsOf, pathwayOf, site, LEVEL_LABEL } from "./content";
import { getLegal } from "./legal";
import { getLessonExtra } from "./lessonExtra";

export interface Meta {
  title: string;
  description: string;
  canonical: string;
  ogType: "website" | "article";
  image?: string;
  jsonLd: object[];
  status: 200 | 404;
  /** Personal pages (exam, my certificates): served, never indexed. */
  noindex?: boolean;
}

const abs = (path: string) => new URL(path, site.url).toString().replace(/\/$/, path === "/" ? "/" : "");

const org = { "@type": "Organization", name: "Doctiling", url: site.productUrl };

/** FR-006: metadata per route, used by the prerender (head) and by the client (document.title). */
export function metaFor(pathname: string): Meta {
  const path = pathname.replace(/\/+$/, "") || "/";
  if (path === "/") {
    return {
      title: `${site.name} — Aprende IA aplicada a documentos`,
      description: site.description,
      canonical: abs("/"),
      ogType: "website",
      jsonLd: [{ "@context": "https://schema.org", "@type": "WebSite", name: site.name, url: site.url, description: site.description, publisher: org }],
      status: 200,
    };
  }
  const rp = /^\/rutas\/([a-z0-9-]+)$/.exec(path);
  if (rp) {
    const p = getPathway(rp[1]);
    if (p) {
      return {
        title: `${p.title} · ${site.name}`,
        description: p.tagline,
        canonical: abs(path),
        ogType: "website",
        jsonLd: [{
          "@context": "https://schema.org",
          "@type": "Course",
          name: p.title,
          description: p.tagline,
          provider: org,
          educationalLevel: LEVEL_LABEL[p.level],
          inLanguage: "es",
          isAccessibleForFree: true,
          hasPart: lessonsOf(p).map((l) => ({ "@type": "LearningResource", name: l.title, url: abs(`/lecciones/${l.id}`) })),
        }],
        status: 200,
      };
    }
  }
  const rl = /^\/lecciones\/([a-z0-9-]+)$/.exec(path);
  if (rl) {
    const l = getLesson(rl[1]);
    if (l) {
      const p = pathwayOf(l.id);
      const ld: object[] = [{
        "@context": "https://schema.org",
        "@type": "LearningResource",
        name: l.title,
        description: l.summary,
        url: abs(path),
        inLanguage: "es",
        isAccessibleForFree: true,
        timeRequired: `PT${l.minutes}M`,
        learningResourceType: "Lección",
        provider: org,
        ...(p ? { isPartOf: { "@type": "Course", name: p.title, url: abs(`/rutas/${p.id}`) } } : {}),
      }];
      if (l.videoId) {
        ld.push({
          "@context": "https://schema.org",
          "@type": "VideoObject",
          name: l.title,
          description: l.summary,
          thumbnailUrl: `https://i.ytimg.com/vi/${l.videoId}/hqdefault.jpg`,
          embedUrl: `https://www.youtube-nocookie.com/embed/${l.videoId}`,
          contentUrl: `https://www.youtube.com/watch?v=${l.videoId}`,
          duration: `PT${l.minutes}M`,
        });
      }
      return {
        title: `${l.title} · ${site.name}`,
        description: l.summary,
        canonical: abs(path),
        ogType: "article",
        // Share preview: the lesson's own illustration (JPG: every network reads it), else the video thumbnail.
        image: getLessonExtra(l.id)?.image ? abs(`/img/lecciones/og/${l.id}.jpg`)
          : l.videoId ? `https://i.ytimg.com/vi/${l.videoId}/hqdefault.jpg` : undefined,
        jsonLd: ld,
        status: 200,
      };
    }
  }
  const exam = /^\/rutas\/([a-z0-9-]+)\/examen$/.exec(path);
  if (exam && getPathway(exam[1])) {
    return {
      title: `Examen final: ${getPathway(exam[1])!.title} · ${site.name}`,
      description: "Examen final de la ruta y certificado de finalización.",
      canonical: abs(path), ogType: "website", jsonLd: [], status: 200, noindex: true,
    };
  }
  const legal = getLegal(path);
  if (legal) {
    return { title: `${legal.title} · ${site.name}`, description: legal.description, canonical: abs(path), ogType: "website", jsonLd: [], status: 200 };
  }
  if (path === "/mis-certificados") {
    return { title: `Mis certificados · ${site.name}`, description: site.description, canonical: abs(path), ogType: "website", jsonLd: [], status: 200, noindex: true };
  }
  return {
    title: `Página no encontrada · ${site.name}`,
    description: site.description,
    canonical: abs("/"),
    ogType: "website",
    jsonLd: [],
    status: 404,
  };
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function headHtml(m: Meta): string {
  const tags = [
    `<title>${esc(m.title)}</title>`,
    `<meta name="description" content="${esc(m.description)}" />`,
    `<link rel="canonical" href="${esc(m.canonical)}" />`,
    `<meta property="og:site_name" content="${esc(site.name)}" />`,
    `<meta property="og:locale" content="es_CO" />`,
    `<meta property="og:type" content="${m.ogType}" />`,
    `<meta property="og:title" content="${esc(m.title)}" />`,
    `<meta property="og:description" content="${esc(m.description)}" />`,
    `<meta property="og:url" content="${esc(m.canonical)}" />`,
    `<meta name="twitter:card" content="${m.image ? "summary_large_image" : "summary"}" />`,
  ];
  if (m.image) tags.push(`<meta property="og:image" content="${esc(m.image)}" />`);
  if (m.status === 404 || m.noindex) tags.push(`<meta name="robots" content="noindex" />`);
  for (const ld of m.jsonLd) tags.push(`<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, "\\u003c")}</script>`);
  return tags.join("\n    ");
}
