# CLAUDE.md — doctiling-academy

Doctiling Academy (`doctiling.academy`): free AI pathways taught with real Doctiling examples. A static SPA
(Vite + React + Tailwind) pre-rendered per route, hosted on Vercel. **Public repo**: nothing secret, no `.env`.
Spec: doctiling-workspace `specs/academy/` (PRD + plan + tasks).

- **Content is the product**: everything comes from `content/academy.json` (pathways → modules → lessons). Change
  it through the skills `nueva-leccion`, `pathway`, `enlazar-video`; `npm run content` validates it (in the gate).
- **Claims come from the product**: every «Así lo hace Doctiling» is checked against what Doctiling really does
  (doctiling-landing copy, the live studio, doctiling-marketing `posicionamiento/`). No invented numbers, no prices,
  ISO 27001 never "certified". The product domain is `doctiling.app`; `doctiling.com` is not ours (lint `WRONG-DOMAIN`).
- **One look**: colours are `@doctiling/brand` `darkColors` in `src/styles.css` (`tests/brand.test.ts` fails if
  they drift); pages and components never hard-code a colour (lint `NO-HEX`). Fonts Fraunces + Inter, self-hosted.
- **Videos** live on YouTube (@doctiling) and are embedded with `youtube-nocookie.com` behind a click facade.
  Uploading a video is publishing: only with the owner's explicit yes.
- **Progress + sign-in** (spec 002): without a session, progress lives in the browser (`localStorage`,
  `academy.progress.v1`) and stops at `FREE_LESSONS_PER_PATHWAY` (2) done lessons per pathway — lessons stay open to
  read and watch. Beyond that, Google sign-in; progress then lives in Turso via `/api/*` (Vercel functions in `api/`,
  one handler in `server/handlers.ts`). One cookie only: `academy_session` (HttpOnly, signed). Secrets
  (`TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN`, `SESSION_SECRET`, `GOOGLE_CLIENT_ID`) live only in Vercel. The test
  sign-in exists only in the Vite middleware (`server/vite-plugin.ts`), never in `api/`. Subscription needs its own spec.
- **Final exam + certificate** (spec 003): one exam per pathway (≤ 25 questions, 30 min, 80 %, retry after 24 h),
  only with a session and every lesson done (checked on the server). **The real question bank never lives here**
  (public repo): it lives in doctiling-marketing `academia/examenes/<ruta>.json` and goes to Turso with
  `node scripts/cargar-examenes.mjs <carpeta> --load`; locally the test sign-in uses the fictitious
  `content/examenes-ejemplo.json`. The browser never receives answers. Certificates are public at
  `/certificados/<código>` (a function: `vercel.json` rewrite → `api/certificate-page.ts`, `noindex`), printable to PDF,
  with «Agregar a LinkedIn». Lessons are marked only after watching the tutorial (≥ 90 %).
- **Reading metrics**: page views from Vercel Web Analytics (cookie-less); how far lessons are read from our own
  anonymous counters (`/api/events` → Turso `lesson_events`: day, lesson, event, n — no user, no IP), events listed in
  `src/analytics.ts`. Report: `npm run lectura [días]` (uses the owner's `turso` CLI session).
- **Deploy**: Vercel, only when the owner says so (skill `desplegar`). Local check first: `npm run build && npm run preview`.
- **Gate (BLOCKING)**: `npm run gate` — content · typecheck · build + prerender · tests (+ the harness signals).
- **Agent harness**: [raalzate/agent-harness](https://github.com/raalzate/agent-harness) — this repo's harness in
  `docs/arnes.md`, its only specific file `.claude/harness.config.json`; principles in `CONSTITUTION.md`; verified
  state in `STATUS.md`; incidents in `docs/gotchas.md` via `/lesson`. Install the git hooks once per clone:
  `npm run hooks:install`.
- Commits that touch code reference an issue (`#N`) or carry a `no-issue: <why>` line (`commit-msg`); branches are
  `type/what`; `main` only by PR (`pre-push`).

## Map

| Path | What |
|---|---|
| `content/academy.json` · `content/schema.json` | the site's content and its documented shape |
| `src/content.ts` | typed access: lookups, order, neighbours, UTM links, every route |
| `src/progress.tsx` · `src/auth.tsx` | progress (local or account) + the wall; Google session |
| `server/` · `api/` | the `/api/*` handler (session, progress, account) on libSQL/Turso; Vercel entry points |
| `server/exams.ts` · `server/certificate-page.ts` | exam draw/grade/time/retry + certificates (spec 003); the public certificate page |
| `src/pages/ExamPage.tsx` · `src/pages/MyCertificates.tsx` · `src/components/ExamBlock.tsx` | exam, result, issuing; my certificates; the block on each pathway page |
| `src/legal.ts` · `src/pages/LegalPage.tsx` | `/terminos` and `/privacidad` (with cookies): they state what this site stores and loads — change them with any change to data, cookies or third parties, and bump `src/legalVersion.ts`: sign-in stores the accepted version and date in Turso `legal_acceptances` |
| `src/seo.ts` | title, description, canonical, OG, JSON-LD per route |
| `src/pages/` · `src/components/` | Home, PathwayPage (map + badge), LessonPage (player + chapters/transcript, written lesson, live demo steps, quiz), NotFound |
| `content/lecciones/<id>.json` · `src/lessonExtra.ts` | per-lesson written version, chapters and transcripts, built from the published videos by `node scripts/import-lecciones.mjs` (reads `../marketing/piezas/videos/academia`); loaded per lesson, embedded in its pre-rendered page |
| `src/entry-client.tsx` · `src/entry-server.tsx` · `scripts/prerender.mjs` | hydrate / render to string / write `dist/**.html`, sitemap, robots, 404 |
| `scripts/validate-content.mjs` | content rules (also imported by `tests/content.test.ts`) |
| `.claude/skills/` | the back office: `nueva-leccion`, `pathway`, `enlazar-video`, `desplegar` |
