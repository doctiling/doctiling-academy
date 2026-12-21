import { afterEach, describe, expect, it, vi } from "vitest";
import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAt } from "./render";
import { lessonsOf, pathways } from "../src/content";
import { readDone } from "../src/progress";

const [first, second] = lessonsOf(pathways[0]);

/** What the YouTube iframe posts back to the page. */
function playerSays(info: Record<string, number>) {
  const frame = document.querySelector("iframe")!;
  act(() => {
    window.dispatchEvent(new MessageEvent("message", { data: JSON.stringify({ event: "infoDelivery", info }), source: frame.contentWindow }));
  });
}

afterEach(() => vi.unstubAllGlobals());

describe("progress follows what the person does", () => {
  it("the lesson is marked as done when its tutorial ends, and says so", async () => {
    renderAt(`/lecciones/${first.id}`);
    await userEvent.click(screen.getByRole("button", { name: /Reproducir video/ }));
    playerSays({ playerState: 0, currentTime: 351, duration: 351 });
    await waitFor(() => expect(readDone().has(first.id)).toBe(true));
    expect(screen.getByRole("status")).toHaveTextContent("Lección completada");
  });

  it("90 % of the tutorial is enough; less is not", async () => {
    renderAt(`/lecciones/${first.id}`);
    await userEvent.click(screen.getByRole("button", { name: /Reproducir video/ }));
    playerSays({ playerState: 1, currentTime: 200, duration: 351 });
    expect(readDone().has(first.id)).toBe(false);
    playerSays({ playerState: 1, currentTime: 320, duration: 351 });
    await waitFor(() => expect(readDone().has(first.id)).toBe(true));
  });

  it("the live demo ending does not mark the lesson by itself", async () => {
    renderAt(`/lecciones/${first.id}`);
    await userEvent.click(within(screen.getByRole("list", { name: "Videos de la lección" })).getByRole("button", { name: /Demo en vivo/ }));
    playerSays({ playerState: 0, currentTime: 120, duration: 120 });
    expect(readDone().has(first.id)).toBe(false);
  });

  it("the boxes in the side panel mark and unmark any lesson of the pathway", async () => {
    renderAt(`/lecciones/${first.id}`);
    const box = screen.getByRole("checkbox", { name: `Marcar «${second.title}» como completada` });
    await userEvent.click(box);
    expect(readDone().has(second.id)).toBe(true);
    await userEvent.click(screen.getByRole("checkbox", { name: `Desmarcar «${second.title}» como completada` }));
    expect(readDone().has(second.id)).toBe(false);
  });

  it("a save that fails with a session is said out loud, reverted, and can be retried", async () => {
    let fail = true;
    const done = new Set<string>();
    vi.stubGlobal("fetch", async (path: string, init: RequestInit = {}) => {
      const method = init.method ?? "GET";
      const ok = (x: unknown) => new Response(JSON.stringify(x), { status: 200 });
      if (path === "/api/session") return ok({ user: { id: "dev:e", email: "e@prueba.local", name: "Estudiante" }, googleClientId: null, devLogin: false });
      if (path === "/api/progress" && method === "POST") return ok({ done: [...done] });
      if (path === "/api/progress" && method === "PUT") {
        if (fail) return new Response(JSON.stringify({ error: "error del servidor" }), { status: 500 });
        done.add(JSON.parse(String(init.body)).id);
        return ok({ done: [...done] });
      }
      return new Response("{}", { status: 404 });
    });
    vi.spyOn(console, "error").mockImplementation(() => {});
    renderAt(`/lecciones/${first.id}`);
    expect(await screen.findByRole("button", { name: /Cuenta de Estudiante/ })).toBeInTheDocument();
    await userEvent.click(screen.getAllByRole("button", { name: "Marcar como completada" })[0]);
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(`No se pudo guardar tu avance en «${first.title}»`);
    expect(screen.getAllByRole("button", { name: "Marcar como completada" })[0]).toBeInTheDocument();
    fail = false;
    await userEvent.click(within(alert).getByRole("button", { name: "Reintentar" }));
    await waitFor(() => expect(done.has(first.id)).toBe(true));
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
