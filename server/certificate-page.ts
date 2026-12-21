import type { Certificate } from "./exams.js";

/**
 * Spec 003 US3/US4: the certificate as a standalone page — what anyone sees at /certificados/<code>, what the owner
 * prints to PDF and what a shared link previews. Rendered by a function (certificates are born after the build),
 * self-contained (inline CSS, no app bundle), never indexed.
 */

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[ch]!);

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
export const longDate = (ms: number) => {
  const d = new Date(ms);
  return `${d.getUTCDate()} de ${MONTHS[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;
};

/** LinkedIn «Add license or certification» with everything filled (FR-009). */
export function linkedInAddUrl(cert: Certificate, url: string): string {
  const d = new Date(cert.issuedAt);
  const q = new URLSearchParams({
    startTask: "CERTIFICATION_NAME",
    name: `Certificado de finalización: ${cert.pathwayTitle}`,
    organizationName: "Doctiling Academy",
    issueYear: String(d.getUTCFullYear()),
    issueMonth: String(d.getUTCMonth() + 1),
    certUrl: url,
    certId: cert.code,
  });
  return `https://www.linkedin.com/profile/add?${q}`;
}

const markSvg = (cap: string, band: string) => `<svg viewBox="4 4 92 92" width="44" height="44" aria-hidden="true"><rect x="22" y="44" width="26" height="22" rx="5" fill="#3A4E61"/><rect x="52" y="44" width="26" height="22" rx="5" fill="#798A75"/><rect x="22" y="70" width="26" height="22" rx="5" fill="#B0B7A8"/><rect x="52" y="70" width="26" height="22" rx="5" fill="#BE4037"/><path d="M50 8 L93 25 L50 42 L7 25 Z" fill="${cap}"/><path d="M28 33.5 L50 42 L72 33.5 L72 40 Q50 48 28 40 Z" fill="${band}"/><path d="M50 25 L84 29 L84 46" fill="none" stroke="#BE4037" stroke-width="3" stroke-linecap="round"/><rect x="80.5" y="44" width="7" height="10" rx="2" fill="#BE4037"/><circle cx="50" cy="25" r="3.2" fill="#BE4037"/></svg>`;
/** Cream cap on the dark pages, navy cap on the light certificate. */
const MARK = markSvg("#E8E2D9", "#C2B3A3");
const MARK_ON_LIGHT = markSvg("#2C3D4E", "#798A75");

const CSS = `
*{box-sizing:border-box}body{margin:0;background:#181F25;color:#E8E2D9;font:16px/1.5 Inter,system-ui,-apple-system,Segoe UI,sans-serif}
a{color:#92A58D}.wrap{max-width:1040px;margin:0 auto;padding:32px 20px 56px}
.top{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:24px;font-size:14px;color:#B0A99B}
.ok{display:inline-flex;align-items:center;gap:8px;border:1px solid #92A58D;color:#92A58D;border-radius:999px;padding:4px 12px;font-weight:600}
.cert{-webkit-print-color-adjust:exact;print-color-adjust:exact;position:relative;aspect-ratio:1.414/1;background:#F6F2EA;color:#1E262F;border-radius:18px;padding:6% 7%;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 30px 80px rgba(0,0,0,.45)}
.cert:before{content:"";position:absolute;inset:14px;border:2px solid #C2B3A3;border-radius:12px;pointer-events:none}
.brand{display:flex;align-items:center;gap:12px;font:600 22px Georgia,'Fraunces',serif}.brand em{color:#798A75;font-style:normal}
.kicker{margin-top:7%;letter-spacing:.18em;text-transform:uppercase;font-size:13px;font-weight:700;color:#798A75}
.title{font:600 clamp(26px,4.4vw,46px)/1.1 Georgia,'Fraunces',serif;margin:.3em 0 0}
.to{margin-top:5%;font-size:15px;color:#5B6470}.name{font:600 clamp(28px,5vw,54px)/1.1 Georgia,'Fraunces',serif;margin:.15em 0 0;border-bottom:2px solid #C2B3A3;padding-bottom:.2em}
.path{margin-top:4%;font-size:clamp(15px,1.8vw,19px)}.path b{font-weight:700}
.foot{margin-top:auto;display:flex;justify-content:space-between;align-items:flex-end;gap:20px;font-size:13px;color:#5B6470}
.foot b{display:block;color:#1E262F;font-size:15px}.tiles{position:absolute;right:-40px;top:-40px;opacity:.12;transform:rotate(12deg)}
.actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:24px}.btn{border:0;cursor:pointer;border-radius:999px;padding:10px 18px;font:600 15px Inter,system-ui,sans-serif;text-decoration:none;display:inline-block}
.primary{background:#92A58D;color:#181F25}.ghost{background:transparent;border:1px solid #36424E;color:#E8E2D9}
.note{margin-top:18px;font-size:13px;color:#B0A99B}
.missing{max-width:560px;margin:12vh auto;text-align:center}.missing h1{font:600 36px Georgia,'Fraunces',serif}
@page{size:A4 landscape;margin:0}
@media print{body{background:#fff}.wrap{max-width:none;padding:0}.top,.actions,.note{display:none}.cert{border-radius:0;box-shadow:none;width:297mm;height:210mm;aspect-ratio:auto}}
`;

export function certificatePage(cert: Certificate | null, origin: string): string {
  if (!cert) {
    return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Certificado no encontrado · Doctiling Academy</title><link rel="icon" href="/favicon.svg"><style>${CSS}</style></head>
<body><main class="missing"><div class="brand" style="justify-content:center">${MARK}<span>Doctiling <em>Academy</em></span></div>
<h1>Este certificado no existe</h1><p>El código no corresponde a ningún certificado emitido, o su titular borró su cuenta.</p>
<p><a href="/">Ir a Doctiling Academy</a></p></main></body></html>`;
  }
  const url = `${origin}/certificados/${cert.code}`;
  const title = `${cert.name} completó «${cert.pathwayTitle}» · Doctiling Academy`;
  const desc = `Certificado de finalización de Doctiling Academy, emitido el ${longDate(cert.issuedAt)}. Código ${cert.code}.`;
  const og = `${origin}/img/certificado/${cert.pathwayId}.jpg`;
  const share = encodeURIComponent(url);
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>${esc(title)}</title><meta name="description" content="${esc(desc)}">
<link rel="icon" href="/favicon.svg"><link rel="canonical" href="${esc(url)}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Doctiling Academy"><meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${esc(og)}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<style>${CSS}</style></head><body><div class="wrap">
<div class="top"><a href="/" style="color:inherit;text-decoration:none">← Doctiling Academy</a><span class="ok">✓ Verificado por Doctiling Academy</span></div>
<article class="cert" aria-label="Certificado">
<svg class="tiles" width="260" height="260" viewBox="0 0 100 100" aria-hidden="true"><rect x="6" y="6" width="41" height="41" rx="8" fill="#3A4E61"/><rect x="53" y="6" width="41" height="41" rx="8" fill="#798A75"/><rect x="6" y="53" width="41" height="41" rx="8" fill="#B0B7A8"/><rect x="53" y="53" width="41" height="41" rx="8" fill="#BE4037"/></svg>
<div class="brand">${MARK_ON_LIGHT}<span>Doctiling <em>Academy</em></span></div>
<div class="kicker">Certificado de finalización</div>
<p class="to">Se otorga a</p><p class="name">${esc(cert.name)}</p>
<p class="path">por completar la ruta <b>${esc(cert.pathwayTitle)}</b> —todas sus lecciones en video— y aprobar su examen final.</p>
<div class="foot"><div><b>${longDate(cert.issuedAt)}</b>Fecha de emisión</div><div><b>${cert.code}</b>Código de verificación</div><div style="text-align:right"><b>doctiling.academy/certificados/${cert.code}</b>Verifícalo en</div></div>
</article>
<div class="actions">
<button class="btn primary" onclick="window.print()">Descargar PDF</button>
<a class="btn ghost" href="${esc(linkedInAddUrl(cert, url))}" target="_blank" rel="noopener">Agregar a LinkedIn</a>
<a class="btn ghost" href="https://www.linkedin.com/sharing/share-offsite/?url=${share}" target="_blank" rel="noopener">Compartir en LinkedIn</a>
<a class="btn ghost" href="https://wa.me/?text=${share}" target="_blank" rel="noopener">WhatsApp</a>
<button class="btn ghost" onclick="navigator.clipboard.writeText(location.href).then(()=>{this.textContent='Enlace copiado'})">Copiar enlace</button>
</div>
<p class="note">«Descargar PDF» abre la impresión: elige «Guardar como PDF». Este es un certificado de finalización de un curso gratuito; no es una acreditación oficial.</p>
</div></body></html>`;
}
