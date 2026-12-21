---
name: enlazar-video
description: >-
  Attach a YouTube video to a Doctiling Academy lesson (videoId), or prepare and upload the lesson video to the
  @doctiling channel with the owner's yes. Use when asked to link a video, "pon el video", "sube el video de la
  lección", or when a lesson shows «Video en producción».
---

# Enlazar video

1. **Video ya en YouTube**: toma el id de 11 caracteres de la URL (`youtube.com/watch?v=<id>`, `youtu.be/<id>` o
   `youtube.com/shorts/<id>`) y ponlo en `lessons[].videoId`. Ajusta `minutes` a la duración real.
   El anexo «demo en vivo en Doctiling» va en `lessons[].demoVideoId` (mismo formato; la página lo muestra como
   «Anexo: demo en Doctiling» debajo del tutorial). Los ids y metadatos salen de `../marketing/piezas/videos/academia/`.
   Si cambió un video (guion, subtítulos o capítulos), regenera su lección escrita y transcripciones:
   `node scripts/import-lecciones.mjs` → `content/lecciones/<id>.json`.
2. **Video por producir**: las piezas se hacen en `../marketing` (skills `video-promo`, `explainer-video`,
   `marketing-video`). Formato horizontal 16:9 para lecciones.
3. **Subir a YouTube es publicar**: solo con el sí explícito del dueño, por video. Se sube con claude-in-chrome en
   YouTube Studio del canal @doctiling (nunca la cuenta personal). Título = título de la lección; descripción =
   `summary` + enlace `https://doctiling.academy/lecciones/<id>`; lista de reproducción = el pathway.
   Regístralo en `../marketing/redes/publicaciones.md`.
4. `npm run gate` (el validador rechaza ids mal formados) y mira la lección en local: miniatura con botón de
   reproducir; el reproductor solo carga al clic (`youtube-nocookie.com`).
