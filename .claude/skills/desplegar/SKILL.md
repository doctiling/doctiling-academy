---
name: desplegar
description: >-
  Deploy Doctiling Academy to Vercel (preview or production) and verify it, or set up the doctiling.academy domain.
  Use when the owner says "despliega", "publica la academia", "sube a Vercel", or asks about the domain/DNS.
---

# Desplegar

Producción y DNS **solo con el sí del dueño**, cada vez.

1. **Antes**: `main` al día y `npm run gate` verde (es lo mismo que corre CI). Sin gate verde no se despliega.
2. **Primera vez** (una sola): el dueño conecta el repo `doctiling/doctiling-academy` en Vercel (Import Project;
   Framework: Vite; build y output salen de `vercel.json`). Desde ahí cada PR tiene preview y `main` despliega.
   Alternativa por CLI: `npx vercel link` y `npx vercel --prod` (la sesión la inicia el dueño: `! npx vercel login`).
3. **Variables en Vercel** (Settings → Environment Variables, Production y Preview; nunca en el repo, es público):
   - `TURSO_DATABASE_URL` y `TURSO_AUTH_TOKEN`: el dueño crea la base (`turso db create doctiling-academy`,
     `turso db show --url doctiling-academy`, `turso db tokens create doctiling-academy`). Las tablas las crea la API.
   - `GOOGLE_CLIENT_ID`: cliente OAuth «Aplicación web» en el proyecto de Google `doctiling`, orígenes autorizados
     `https://doctiling.academy` (y `http://localhost:4173` para probar en local).
   - `SESSION_SECRET`: 32+ bytes aleatorios (`openssl rand -hex 32`). Cambiarlo cierra todas las sesiones.
   Sin alguna de ellas `/api/*` responde 503 «servidor sin configurar» y el muro dice que el login no está disponible.
4. **Dominio** `doctiling.academy` (comprado en GoDaddy por el dueño): en Vercel → Settings → Domains agrega
   `doctiling.academy` y `www.doctiling.academy`; en GoDaddy DNS: `A @ 76.76.21.21` y `CNAME www cname.vercel-dns.com`
   (o los valores exactos que muestre Vercel). Redirige `www` → apex.
5. **Verifica** después de desplegar:
   - `curl -sI https://doctiling.academy/` → 200; `curl -s https://doctiling.academy/lecciones/rag-en-una-leccion | grep '<title>'`
     trae el título de la lección (HTML pre-renderizado).
   - `/sitemap.xml` y `/robots.txt` responden; una ruta inventada devuelve 404.
   - Abre `/`, una ruta y una lección en el navegador; marca una lección y vuelve al mapa.
   - `curl -s https://doctiling.academy/api/session` → `{"user":null,"googleClientId":"…","devLogin":false}`
     (`devLogin` en `true` aquí sería un fallo grave: no desplegar).
   - Marca 2 lecciones de una ruta, intenta la 3.ª: sale «Guarda tu avance» con el botón de Google; entra y comprueba
     que las 3 quedan hechas y siguen tras recargar.
6. Después: enviar `https://doctiling.academy/sitemap.xml` en Search Console (cuenta del dueño) y anotar en
   `STATUS.md` qué commit quedó en producción.
