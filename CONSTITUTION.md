# Constitution — doctiling-academy

**Version 1.0.0** · Principles of Doctiling Academy (static site, public repo). Every principle states its strength:
**BLOCKING** names the command that fails; otherwise it is **REVIEW** (judged by the `reviewer` subagent and the
human). Amendments bump the version, in their own commit.

## P1 — Nothing ships without a green gate · BLOCKING

*Mechanism:* `npm run gate` (`scripts/gate.mjs` over `gate.signals`: harness self-test · docs link-check ·
convention lint · artifacts in place · content · typecheck · build + prerender · tests · code index · hook
latency), the `Stop` hook (`.claude/hooks/gate-stop.mjs`), and `.github/workflows/ci.yml` on every push and PR.
An omitted signal is not green.

## P2 — Assertion integrity · REVIEW

An assertion is never adjusted to make a test pass; a wrong test is fixed in its own commit.

## P3 — The JSON is the site, and it is valid · BLOCKING

Every pathway, module and lesson comes from `content/academy.json`; ids are unique, every lesson belongs to exactly
one pathway, prerequisites exist, video ids are YouTube ids, quiz answers point at an option.

*Mechanism:* `node scripts/validate-content.mjs` (gate signal `content`) and `tests/content.test.ts`.

## P4 — Every page is readable without JavaScript and findable · BLOCKING

*Mechanism:* `npm run build` (gate signal `build + prerender`) writes one HTML per route with title, description,
canonical and JSON-LD; `tests/prerender.test.ts` checks it over `dist/`.

## P5 — One look: the Doctiling palette · BLOCKING

*Mechanism:* `tests/brand.test.ts` (theme = `@doctiling/brand` `darkColors`; no stray hex in `src/`) and the
`NO-HEX` rule of `node scripts/repo-lint.mjs`.

## P6 — Claims are true · REVIEW

«Así lo hace Doctiling» describes what the product really does today; no invented numbers, no prices, no
"certified". The product domain is doctiling.app (`WRONG-DOMAIN` lint rule is BLOCKING for that part).

## P7 — Nothing is published without the owner's yes · REVIEW

Uploading a video, deploying to production and touching DNS are the owner's call, each time.

## P8 — Work is recorded and enters by PR · BLOCKING

*Mechanism:* `.githooks/commit-msg` (`#N` or `no-issue: <why>` on code commits) and `.githooks/pre-push`
(`main` only by pull request) + `scripts/cycle-check.mjs` (branch names).

## P9 — Conduct on error · REVIEW

Read the real output before retrying; after 2 failed attempts on the same error, stop and escalate.
