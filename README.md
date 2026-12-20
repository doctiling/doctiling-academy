# Doctiling Academy

Aprende IA aplicada a documentos, con ejemplos reales de un producto en producción: **[doctiling.academy](https://doctiling.academy)**.

Rutas de aprendizaje (pathways) gratuitas — fundamentos de LLM, embeddings, RAG con citas verificables, búsqueda
híbrida, agentes, MCP y seguridad — donde cada lección termina con «Así lo hace Doctiling».

## Cómo está hecho

- Sitio estático: Vite + React + Tailwind, pre-renderizado por ruta (cada lección es una página HTML indexable).
- Todo el contenido sale de [`content/academy.json`](content/academy.json); los videos están en YouTube.
- Puedes hacer 2 lecciones por ruta sin cuenta (el progreso queda en tu navegador). Para seguir marcando tu avance
  entras con Google y tu ruta se guarda en tu cuenta (Turso, vía funciones de Vercel). Las lecciones y los videos
  son abiertos para todos.

## Desarrollo

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # dist/ pre-renderizado + sitemap
npm run preview    # http://localhost:4173, como en producción (con /api local y «estudiante de prueba»)
npm run gate       # la verificación completa (igual que CI)
```

© Doctiling. Ver [LICENSE](LICENSE).
