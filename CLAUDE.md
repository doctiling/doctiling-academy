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
- **Progress** lives only in the visitor's browser (`localStorage`, `academy.progress.v1`). No accounts, cookies or
  analytics in v1; subscription is v2 and needs its own spec.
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
| `src/progress.tsx` | progress in localStorage (read after mount: hydration-safe) |
| `src/seo.ts` | title, description, canonical, OG, JSON-LD per route |
| `src/pages/` · `src/components/` | Home, PathwayPage (map + badge), LessonPage (video, concepts, quiz), NotFound |
| `src/entry-client.tsx` · `src/entry-server.tsx` · `scripts/prerender.mjs` | hydrate / render to string / write `dist/**.html`, sitemap, robots, 404 |
| `scripts/validate-content.mjs` | content rules (also imported by `tests/content.test.ts`) |
| `.claude/skills/` | the back office: `nueva-leccion`, `pathway`, `enlazar-video`, `desplegar` |
