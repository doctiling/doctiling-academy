import { site } from "../content";

// Doctiling's live profiles: same list and marks (Simple Icons, CC0) as doctiling-landing src/social.ts and BrandIcon.
const PROFILES = [
  { label: "YouTube", url: site.youtube, d: "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" },
  { label: "X", url: "https://x.com/doctiling", d: "M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" },
  { label: "Facebook", url: "https://www.facebook.com/profile.php?id=61597137983933", d: "M9.101 23.691v-7.98H6.627v-3.667h2.474v-1.58c0-4.085 1.848-5.978 5.858-5.978.401 0 .955.042 1.468.103a8.68 8.68 0 0 1 1.141.195v3.325a8.623 8.623 0 0 0-.653-.036 26.805 26.805 0 0 0-.733-.009c-.707 0-1.259.096-1.675.309a1.686 1.686 0 0 0-.679.622c-.258.42-.374.995-.374 1.752v1.297h3.919l-.386 2.103-.287 1.564h-3.246v8.245C19.396 23.238 24 18.179 24 12.044c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.628 3.874 10.35 9.101 11.647Z" },
];

export function SocialLinks() {
  return (
    <ul aria-label="Redes de Doctiling" className="flex gap-2">
      {PROFILES.filter((p) => p.url).map((p) => (
        <li key={p.label}>
          <a href={p.url} target="_blank" rel="me noopener" aria-label={p.label} title={p.label}
            className="inline-flex size-10 items-center justify-center rounded-full border border-line bg-card text-muted-ink transition-colors hover:border-primary hover:text-ink">
            <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d={p.d} /></svg>
          </a>
        </li>
      ))}
    </ul>
  );
}
