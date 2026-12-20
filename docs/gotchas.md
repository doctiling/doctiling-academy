# Gotchas — what already cost us hours

Fixed format: **observable symptom → root cause → rule → the mechanism that now fails**. Written when
the cost is paid (`/lesson <incident>`). The `Mecanismo:` line is mandatory and the harness self-test
enforces the four lines; with no executable mechanism, write "ninguno ejecutable: <why>".

---

### GOTCHA: a pre-rendered route served the home page in `vite preview`

Síntoma: `/lecciones/mcp` showed the home title in local preview (2026-12-19).
Causa:   the prerender wrote `lecciones/mcp/index.html`; `vite preview` does not resolve directory indexes without
         a trailing slash and fell back to the SPA `index.html`.
Regla:   write `lecciones/mcp.html`: both `vite preview` and Vercel (`cleanUrls`) serve it at `/lecciones/mcp`.
Mecanismo: `tests/prerender.test.ts` reads `dist/<route>.html` for every route.
