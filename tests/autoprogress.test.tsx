import { afterEach, describe, expect, it, vi } from "vitest";
import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAt, watchTutorial } from "./render";
import { lessonsOf, pathways } from "../src/content";
import { readDone, writeDone } from "../src/progress";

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

  it("the side panel unmarks done lessons; pending ones are not clickable", async () => {
    writeDone(new Set([second.id]));
    renderAt(`/lecciones/${first.id}`);
    expect(screen.queryByRole("button", { name: `Desmarcar «${first.title}»` })).toBeNull();
    await userEvent.click(screen.getByRole("button", { name: `Desmarcar «${second.title}»` }));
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
    await watchTutorial();
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(`No se pudo guardar tu avance en «${first.title}»`);
    expect(screen.getAllByRole("button", { name: "Marcar como completada" })[0]).toBeInTheDocument();
    fail = false;
    await userEvent.click(within(alert).getByRole("button", { name: "Reintentar" }));
    await waitFor(() => expect(done.has(first.id)).toBe(true));
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("moving to another lesson", () => {
  it("starts the next lesson on its cover: no «A continuación», no demo, not marked", async () => {
    const { lessonsOf, pathways } = await import("../src/content");
    const [a, b] = lessonsOf(pathways[0]);
    renderAt(`/lecciones/${a.id}`);
    await watchTutorial();
    expect(screen.getByRole("dialog", { name: "A continuación" })).toBeInTheDocument();
    await userEvent.click(within(screen.getByRole("list", { name: "Videos de la lección" }).closest("aside")!).getAllByRole("link", { name: new RegExp(b.title.slice(0, 20)) })[0]);
    expect(await screen.findByRole("heading", { level: 1, name: b.title })).toBeInTheDocument();
    expect(screen.queryByRole("dialog", { name: "A continuación" })).toBeNull();
    expect(document.querySelector("iframe")).toBeNull();
    expect(screen.getByRole("button", { name: /Reproducir video/ })).toBeInTheDocument();
    expect(readDone().has(b.id)).toBe(false);
  });
});

describe("anonymous reading counters (client)", () => {
  it("a lesson view, the «read» button, a tab and the watched tutorial are counted once each", async () => {
    const { resetTracked } = await import("../src/analytics");
    resetTracked();
    const events: { lesson: string; event: string }[] = [];
    vi.stubGlobal("fetch", async (path: string, init: RequestInit = {}) => {
      if (path === "/api/events") events.push(JSON.parse(String(init.body)));
      return new Response("{}", { status: path === "/api/events" ? 204 : 404 });
    });
    const { lessonsOf, pathways } = await import("../src/content");
    const l = lessonsOf(pathways[0])[0];
    renderAt(`/lecciones/${l.id}`);
    await userEvent.click(screen.getByRole("tab", { name: "Resumen y repaso" }));
    await userEvent.click(screen.getByRole("button", { name: /Leer la lección · \d+ min/ }));
    await userEvent.click(screen.getByRole("tab", { name: "Resumen y repaso" }));
    await watchTutorial();
    await waitFor(() => expect(events.map((e) => e.event).sort()).toEqual(["boton_leer", "pestana_resumen", "tutorial_visto", "vista"]));
    expect(events.every((e) => e.lesson === l.id)).toBe(true);
  });
});
