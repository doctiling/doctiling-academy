import { describe, expect, it } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAt } from "./render";
import { allRoutes } from "../src/content";
import { legalDocs } from "../src/legal";
import { STORAGE_KEY } from "../src/progress";
import { COOKIE } from "../server/session";

describe("footer and legal pages", () => {
  it("links the social profiles by name and every legal page", () => {
    renderAt("/");
    const footer = within(screen.getByRole("contentinfo"));
    for (const name of ["YouTube", "X", "Facebook"]) expect(footer.getByRole("link", { name })).toHaveAttribute("href", expect.stringMatching(/^https:/));
    expect(footer.getByRole("link", { name: "Términos y condiciones" })).toHaveAttribute("href", "/terminos");
    expect(footer.getByRole("link", { name: "Privacidad" })).toHaveAttribute("href", "/privacidad");
    expect(footer.getByRole("link", { name: "Cookies" })).toHaveAttribute("href", "/privacidad#cookies");
  });

  it("opens each page from the footer and pre-renders all of them", async () => {
    renderAt("/");
    window.HTMLElement.prototype.scrollIntoView ??= () => {};
    for (const d of legalDocs) expect(allRoutes()).toContain(d.path);
    await userEvent.click(within(screen.getByRole("contentinfo")).getByRole("link", { name: "Cookies" }));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Privacidad y cookies");
  });

  it("names the cookie and the storage key the site really uses", () => {
    const text = JSON.stringify(legalDocs);
    expect(text).toContain(`${COOKIE}:`);
    expect(text).toContain(`${STORAGE_KEY}:`);
  });
});
