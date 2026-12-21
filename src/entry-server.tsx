import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router";
import { App } from "./App";
import { allRoutes, appRoutes, site } from "./content";
import { headHtml, metaFor } from "./seo";
import { EXTRA_SCRIPT_ID, getLessonExtra, primeLessonExtras, type LessonExtra } from "./lessonExtra";

// The server bundle carries every lesson's written version; each page embeds only its own.
primeLessonExtras(Object.values(import.meta.glob<LessonExtra>("../content/lecciones/*.json", { eager: true, import: "default" })));

const extraScript = (url: string) => {
  const id = /^\/lecciones\/([a-z0-9-]+)$/.exec(url)?.[1];
  const x = id ? getLessonExtra(id) : undefined;
  return x ? `<script type="application/json" id="${EXTRA_SCRIPT_ID}">${JSON.stringify(x).replace(/</g, "\\u003c")}</script>` : "";
};

export function render(url: string): { html: string; head: string; status: number } {
  const html = renderToString(
    <StrictMode>
      <StaticRouter location={url}>
        <App />
      </StaticRouter>
    </StrictMode>,
  );
  const meta = metaFor(url);
  return { html, head: headHtml(meta) + extraScript(url), status: meta.status };
}

export { allRoutes, appRoutes, site };
