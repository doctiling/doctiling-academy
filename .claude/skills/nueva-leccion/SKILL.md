---
name: nueva-leccion
description: >-
  Add or edit a lesson of Doctiling Academy in content/academy.json — concept, «Así lo hace Doctiling», quiz,
  resources — and place it in a pathway. Use when asked for a new lesson, "agrega una lección", to rewrite one, or
  to turn a topic, a video or a Doctiling feature into a lesson.
---

# Nueva lección

1. **Ubica**: ¿a qué pathway y módulo pertenece? Lee `content/academy.json` (pathways → modules → lessons). Si
   no encaja en ninguno, usa la skill `pathway` primero.
2. **Comprueba lo que dirás de Doctiling** antes de escribirlo: el copy de la landing
   (`../landing/src/i18n/es.json`), `../marketing/posicionamiento/README.md` o el studio en vivo. Nada de cifras
   inventadas, precios ni "certificado". Si no puedes verificar una afirmación, no la escribas: pregunta.
3. **Escribe la entrada** en `lessons` (y su id en `modules[].lessons`, en el orden recomendado):
   - `id` kebab-case único (es la URL: `/lecciones/<id>`); `title` corto; `summary` de 1–2 frases.
   - `minutes`: duración del video (o lectura); `videoId: null` hasta que exista (skill `enlazar-video`).
   - `concepts`: 2–4, cada uno `term` + `text` de una o dos frases, técnicos pero claros.
   - `doctiling.text`: cómo lo resuelve Doctiling, en presente y comprobable; `doctiling.path`: `""` o una ruta del
     producto que empieza con `/` (el enlace lleva UTM solo).
   - `resources`: fuentes primarias (papers, docs oficiales), solo `https://`.
   - `quiz`: una pregunta, 3 opciones, `answer` (índice) y `explanation`.
   - `requires`: ids de lecciones previas, si las hay.
4. **Valida**: `npm run content`, luego `npm run gate`. Revisa la página en local (`npm run build && npm run preview`
   → `http://localhost:4173/lecciones/<id>`).
5. Rama `content/<id>`, commit `feat(content): lección <id>`, PR. Desplegar es otra decisión (skill `desplegar`).
