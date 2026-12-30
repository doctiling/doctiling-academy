import { afterEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAt } from "./render";
import { lessonsOf, pathways } from "../src/content";

const P = pathways[3];
const L = lessonsOf(P).map((l) => l.id);
const user = { id: "dev:e", email: "e@prueba.local", name: "Estudiante" };
const questions = [0, 1, 2].map((i) => ({ id: `q${i}`, lesson: L[i], question: `¿Pregunta ${i}?`, options: ["A", "B", "C", "D"] }));

function fakeApi(over: Partial<Record<string, unknown>> = {}) {
  const calls: { body: any }[] = [];
  const base = { pathway: P.id, size: 3, minutes: 30, passPercent: 80, missing: [], open: null, passed: false, last: null, nextAttemptAt: null, certificate: null, name: "Estudiante" };
  vi.stubGlobal("fetch", async (path: string, init: RequestInit = {}) => {
    const body = init.body ? JSON.parse(String(init.body)) : undefined;
    calls.push({ body });
    const ok = (x: unknown) => new Response(JSON.stringify(x), { status: 200 });
    if (path === "/api/session") return ok({ user, googleClientId: null, devLogin: false });
    if (path === "/api/progress") return ok({ done: L });
    if (path.startsWith("/api/exam?")) return ok({ ...base, ...over });
    if (path === "/api/exam" && body.action === "start") return ok({ attempt: { id: "a1", pathway: P.id, deadlineAt: Date.now() + 1_800_000, now: Date.now(), questions, answers: {} } });
    if (path === "/api/exam" && body.action === "answer") return ok({ ok: true });
    if (path === "/api/exam" && body.action === "submit") {
      const result = { attempt: "a1", correct: 3, total: 3, passed: true, review: [], submittedAt: Date.now() };
      return ok({ result, status: { ...base, passed: true, last: result } });
    }
    if (path === "/api/certificates") return ok({ certificate: { code: "ABCDEFGH23", pathwayId: P.id, pathwayTitle: P.title, name: body.name, issuedAt: Date.now() } });
    return new Response("{}", { status: 404 });
  });
  return calls;
}

afterEach(() => vi.unstubAllGlobals());

describe("final exam and certificate (spec 003)", () => {
  it("the pathway page lists the missing lessons before the exam", async () => {
    fakeApi({ missing: [L[0], L[1]] });
    renderAt(`/rutas/${P.id}`);
    const block = await screen.findByTestId("exam-block");
    await waitFor(() => expect(block).toHaveTextContent("faltan 2 lecciones"));
    expect(within(block).queryByRole("link", { name: "Presentar el examen final" })).toBeNull();
    expect(block).toHaveTextContent("El examen se basa en las lecciones escritas");
  });

  it("signed out, the block asks to sign in", async () => {
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ user: null, googleClientId: null, devLogin: false }), { status: 200 }));
    renderAt(`/rutas/${P.id}`);
    expect(await screen.findByRole("button", { name: "Inicia sesión para presentarlo" })).toBeInTheDocument();
  });

  it("start → answer → deliver → passed → issue the certificate with the confirmed name", async () => {
    const calls = fakeApi();
    const assign = vi.fn();
    vi.stubGlobal("location", { ...window.location, assign });
    renderAt(`/rutas/${P.id}/examen`);
    await userEvent.click(await screen.findByRole("button", { name: "Comenzar el examen" }));
    expect(await screen.findByText("¿Pregunta 0?")).toBeInTheDocument();
    expect(screen.getByRole("timer")).toHaveTextContent(/⏱ (29|30):/);
    for (let i = 0; i < 3; i++) {
      await userEvent.click(screen.getByRole("radio", { name: "B" }));
      if (i < 2) await userEvent.click(screen.getByRole("button", { name: "Siguiente →" }));
    }
    expect(calls.some((c) => c.body?.action === "answer" && c.body.answers.q0 === 1)).toBe(true);
    await userEvent.click(screen.getByRole("button", { name: "Entregar" }));
    expect(await screen.findByTestId("exam-result")).toHaveTextContent("¡Aprobaste! 3 de 3");
    const name = screen.getByRole("textbox", { name: "Nombre en el certificado" });
    await userEvent.clear(name);
    await userEvent.type(name, "Ana Pérez");
    await userEvent.click(screen.getByRole("button", { name: "Emitir mi certificado" }));
    await waitFor(() => expect(assign).toHaveBeenCalledWith("/certificados/ABCDEFGH23"));
    expect(calls.find((c) => c.body?.name)?.body).toEqual({ pathway: P.id, name: "Ana Pérez" });
  });
});
