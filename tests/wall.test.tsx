import { LEGAL_UPDATED } from "../src/legalVersion";
import { afterEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAt, watchTutorial } from "./render";
import { lessonsOf, pathways } from "../src/content";
import { FREE_LESSONS_PER_PATHWAY, STORAGE_KEY, readDone, writeDone } from "../src/progress";

const [a, b, c] = lessonsOf(pathways[0]);
const otherFirst = lessonsOf(pathways[1])[0];
const mark = watchTutorial;

/** A tiny fake of /api/* (the real one is covered by tests/api.test.ts). */
function fakeApi(opts: { signedIn?: boolean; devLogin?: boolean } = {}) {
  let user = opts.signedIn ? { id: "dev:e", email: "e@prueba.local", name: "Estudiante" } : null;
  const done = new Set<string>();
  const calls: { method: string; path: string; body: unknown }[] = [];
  vi.stubGlobal("fetch", async (path: string, init: RequestInit = {}) => {
    const method = init.method ?? "GET";
    const body = init.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ method, path, body });
    const ok = (x: unknown) => new Response(JSON.stringify(x), { status: 200 });
    if (path === "/api/session" && method === "GET") return ok({ user, googleClientId: null, devLogin: !!opts.devLogin });
    if (path === "/api/session" && method === "POST") { user = { id: "dev:e", email: "e@prueba.local", name: "Estudiante" }; return ok({ user }); }
    if (path === "/api/progress" && method === "POST") { for (const id of body.done) done.add(id); return ok({ done: [...done] }); }
    if (path === "/api/progress" && method === "PUT") { if (body.done) done.add(body.id); else done.delete(body.id); return ok({ done: [...done] }); }
    return new Response("{}", { status: 404 });
  });
  return { calls, done };
}

afterEach(() => vi.unstubAllGlobals());

describe("the wall (spec 002 US1)", () => {
  it(`allows ${FREE_LESSONS_PER_PATHWAY} lessons per pathway without a session, then asks to sign in`, async () => {
    writeDone(new Set([a.id, b.id]));
    renderAt(`/lecciones/${c.id}`);
    expect(await screen.findByTestId("wall-hint")).toBeInTheDocument();
    await mark();
    expect(screen.getByRole("dialog", { name: "Guarda tu avance" })).toHaveTextContent(pathways[0].title);
    expect(readDone().has(c.id)).toBe(false);
  });

  it("the limit is per pathway, and unmarking never asks", async () => {
    writeDone(new Set([a.id, b.id]));
    renderAt(`/lecciones/${otherFirst.id}`);
    await mark();
    expect(readDone().has(otherFirst.id)).toBe(true);
    expect(screen.queryByRole("dialog", { name: "Guarda tu avance" })).toBeNull();
  });

  it("unmarking a done lesson past the wall does not open the dialog", async () => {
    writeDone(new Set([a.id, b.id]));
    renderAt(`/lecciones/${b.id}`);
    await userEvent.click((await screen.findAllByRole("button", { name: /Completada/ }))[0]);
    expect(readDone().has(b.id)).toBe(false);
    expect(screen.queryByRole("dialog", { name: "Guarda tu avance" })).toBeNull();
  });

  it("without the API the dialog says sign-in is unavailable and progress stays local", async () => {
    writeDone(new Set([a.id, b.id]));
    renderAt(`/lecciones/${c.id}`);
    await screen.findByTestId("wall-hint");
    await mark();
    expect(await screen.findByRole("alert")).toHaveTextContent("no está disponible");
    await userEvent.click(screen.getByRole("button", { name: "Ahora no" }));
    expect(screen.queryByRole("dialog", { name: "Guarda tu avance" })).toBeNull();
  });
});

describe("signed in (spec 002 US2)", () => {
  it("signing in at the wall moves local progress plus the waiting lesson to the account", async () => {
    const { calls, done } = fakeApi({ devLogin: true });
    writeDone(new Set([a.id, b.id]));
    renderAt(`/lecciones/${c.id}`);
    await screen.findByTestId("wall-hint");
    await mark();
    await userEvent.click(screen.getByRole("button", { name: /estudiante de prueba/ }));
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Guarda tu avance" })).toBeNull());
    await waitFor(() => expect(done).toEqual(new Set([a.id, b.id, c.id])));
    expect(calls.find((x) => x.method === "POST" && x.path === "/api/progress")).toBeTruthy();
    // The dialog's legal notice is what the person accepts: its version travels with the sign-in.
    expect(calls.find((x) => x.method === "POST" && x.path === "/api/session")?.body).toMatchObject({ terms: LEGAL_UPDATED });
    expect(localStorage.getItem(STORAGE_KEY)).toBeNull();
    expect((await screen.findAllByRole("button", { name: /Completada/ }))[0]).toBeInTheDocument();
  });

  it("with a session there is no limit and marks go to the account", async () => {
    const { done } = fakeApi({ signedIn: true });
    renderAt(`/lecciones/${c.id}`);
    expect(await screen.findByRole("button", { name: /Cuenta de Estudiante/ })).toBeInTheDocument();
    await mark();
    await waitFor(() => expect(done.has(c.id)).toBe(true));
    expect(screen.queryByRole("dialog", { name: "Guarda tu avance" })).toBeNull();
  });

  it("the header offers «Iniciar sesión» when signed out", async () => {
    fakeApi();
    renderAt("/");
    await userEvent.click(await screen.findByRole("button", { name: "Iniciar sesión" }));
    expect(screen.getByRole("dialog", { name: "Guarda tu avance" })).toHaveTextContent("cualquier equipo");
  });
});
