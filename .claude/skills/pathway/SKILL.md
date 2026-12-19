---
name: pathway
description: >-
  Create, reorder or retire a pathway (learning route) or module in Doctiling Academy: title, level, accent, badge,
  module order. Use when asked for a new route, "nueva ruta", to reorganise the map, add a module or change the
  recommended order.
---

# Pathway

1. Un pathway = `id`, `title`, `tagline` (una frase con la promesa), `level` (`basico|intermedio|avanzado`),
   `accent` (`sage|sand|navy|alert`: solo colores de la marca), `badge` (`name` corto + `description`) y `modules`.
2. Cada lección vive en **un solo** pathway (el validador falla si se repite o queda huérfana). Para mover una
   lección, quítala del módulo viejo y ponla en el nuevo en el mismo cambio.
3. El orden de `modules[].lessons` es el camino del mapa; `requires` marca dependencias reales, no el orden.
4. Un pathway sin lecciones listas no se publica: deja el borrador en una rama.
5. `npm run gate`; mira el mapa en `http://localhost:4173/rutas/<id>` (`npm run build && npm run preview`): etiquetas
   que no se cortan, módulos legibles en móvil.
6. Retirar un pathway cambia URLs públicas: pide el sí del dueño y deja la lección en otro pathway (no borres URLs
   indexadas sin necesidad).
