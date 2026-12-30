# STATUS — verified state (doctiling-academy)

Printed by the `SessionStart` hook. **Only what a command verified goes here**; what is assumed goes
under "Known debt".

- **Last full gate:** 2026-12-29, branch `feat/lecciones-temas-faltantes` (footer, legal pages, accepted-terms record).
- **Verdict:** GREEN (9/9 signals run: harness self-test · docs link-check · convention lint · artifacts in place ·
  content · typecheck · build + prerender (39 routes + 404) · tests · harness cost; code index OMITTED — no `.codegraph`)
- **Deployed:** yes, `https://doctiling.academy` (Vercel project `doctiling-academy`, by CLI: `npx vercel ls --prod`).

## Known debt

- See `docs/arnes.md` § Known debt.
- `/terminos` and `/privacidad` are drafts: a lawyer has not reviewed them (`LEGAL_REVIEWED` in `src/legal.ts`).
