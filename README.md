# Doctiling Academy

Aprende IA aplicada a documentos, con ejemplos reales de un producto en producción: **[doctiling.academy](https://doctiling.academy)**.

Rutas de aprendizaje (pathways) gratuitas — fundamentos de LLM, embeddings, RAG con citas verificables, búsqueda
híbrida, agentes, MCP y seguridad — donde cada lección termina con «Así lo hace Doctiling».

## Cómo está hecho

- Sitio estático: Vite + React + Tailwind, pre-renderizado por ruta (cada lección es una página HTML indexable).
- Todo el contenido sale de [`content/academy.json`](content/academy.json); los videos están en YouTube.
- El progreso se guarda solo en tu navegador. Sin cuentas, sin cookies.

## Desarrollo

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # dist/ pre-renderizado + sitemap
npm run preview    # http://localhost:4173, como en producción
npm run gate       # la verificación completa (igual que CI)
```

© Doctiling. Ver [LICENSE](LICENSE).
