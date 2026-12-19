import { StrictMode } from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router";
import { App } from "./App";
import { allRoutes, site } from "./content";
import { headHtml, metaFor } from "./seo";

export function render(url: string): { html: string; head: string; status: number } {
  const html = renderToString(
    <StrictMode>
      <StaticRouter location={url}>
        <App />
      </StaticRouter>
    </StrictMode>,
  );
  const meta = metaFor(url);
  return { html, head: headHtml(meta), status: meta.status };
}

export { allRoutes, site };
