import { describe, expect, it } from "vitest";
import { act, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAt, watchTutorial } from "./render";
import { academy, lessonsOf, pathways } from "../src/content";
import { STORAGE_KEY, readDone } from "../src/progress";
import { clock, getLessonExtra } from "../src/lessonExtra";
import { slug } from "../src/components/LessonArticle";

const first = lessonsOf(pathways[0])[0];
const second = lessonsOf(pathways[0])[1];

describe("lesson page (US3)", () => {
  it("without videoId shows «Video en producción» and the rest of the lesson", async () => {
    const lesson = academy.lessons.find((l) => l.id === first.id)!;
    const saved = [lesson.videoId, lesson.demoVideoId] as const;
    lesson.videoId = null;
    lesson.demoVideoId = null;
    try {
      renderAt(`/lecciones/${first.id}`);
      expect(screen.getByTestId("video-pending")).toBeInTheDocument();
      expect(screen.queryByText("Demo en vivo en Doctiling, paso a paso")).toBeNull();
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(first.title);
      expect(screen.getByRole("heading", { name: "Así lo hace Doctiling" })).toBeInTheDocument();
      await userEvent.click(screen.getByRole("tab", { name: "Resumen y repaso" }));
      const concepts = screen.getByRole("heading", { name: "Conceptos clave" }).parentElement!;
      for (const c of first.concepts) expect(within(concepts).getByText(c.term)).toBeInTheDocument();
    } finally {
      [lesson.videoId, lesson.demoVideoId] = saved;
    }
  });

  it("the live demo (annex) is the second video of the lesson and plays from the list", async () => {
    const lesson = academy.lessons.find((l) => l.id === first.id)!;
    const saved = [lesson.videoId, lesson.demoVideoId] as const;
    lesson.videoId = "dQw4w9WgXcQ";
    lesson.demoVideoId = "aBcDeFgHiJk";
    try {
      const { container } = renderAt(`/lecciones/${first.id}`);
      const list = screen.getByRole("list", { name: "Videos de la lección" });
      expect(within(list).getAllByRole("button").map((b) => b.textContent)).toEqual([
        expect.stringMatching(/^1.*Tutorial/), expect.stringMatching(/^2.*Demo en vivo en Doctiling/),
        expect.stringMatching(/Lección escrita · \d+ min de lectura/),
      ]);
      await userEvent.click(within(list).getByRole("button", { name: /Demo en vivo/ }));
      expect(container.querySelector("iframe")!.getAttribute("src")).toMatch(/embed\/aBcDeFgHiJk\?.*enablejsapi=1/);
    } finally {
      [lesson.videoId, lesson.demoVideoId] = saved;
    }
  });

  it("when the tutorial ends it offers the live demo next", async () => {
    const lesson = academy.lessons.find((l) => l.id === first.id)!;
    const { container } = renderAt(`/lecciones/${first.id}`);
    await userEvent.click(screen.getByRole("button", { name: /Reproducir video/ }));
    const frame = container.querySelector("iframe")!;
    act(() => {
      window.dispatchEvent(new MessageEvent("message", {
        data: JSON.stringify({ event: "infoDelivery", info: { playerState: 0, currentTime: 400 } }),
        source: frame.contentWindow,
      }));
    });
    const next = screen.getByRole("dialog", { name: "A continuación" });
    await userEvent.click(within(next).getByRole("button", { name: "Ver la demo" }));
    expect(container.querySelector("iframe")!.getAttribute("src")).toContain(`embed/${lesson.demoVideoId}?`);
  });

  it("chapters and transcript sit beside the video and jump to their moment", async () => {
    const extra = getLessonExtra(first.id)!;
    const { container } = renderAt(`/lecciones/${first.id}`);
    const ch = extra.tutorial.chapters[1];
    await userEvent.click(screen.getByRole("tab", { name: "Capítulos" }));
    await userEvent.click(within(screen.getByRole("list", { name: "Capítulos" })).getByRole("button", { name: new RegExp(ch.title) }));
    expect(container.querySelector("iframe")!.getAttribute("src")).toContain(`&start=${ch.t}`);
    await userEvent.click(screen.getByRole("tab", { name: "Transcripción" }));
    const lines = within(screen.getByRole("list", { name: "Transcripción" })).getAllByRole("button");
    expect(lines.length).toBe(extra.tutorial.transcript.length);
  });

  it("the lesson is also written: every section, its examples and the demo step by step", async () => {
    const extra = getLessonExtra(first.id)!;
    const { container } = renderAt(`/lecciones/${first.id}`);
    expect(screen.getByRole("tab", { name: /Lección escrita · \d+ min/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("heading", { name: "La lección, por escrito" })).toBeInTheDocument();
    for (const p of extra.intro) expect(screen.getByText(p)).toBeInTheDocument();
    for (const sec of extra.article) {
      const h = screen.getByRole("heading", { level: 3, name: sec.title });
      expect(h.parentElement!.parentElement!.id).toBe(slug(sec.title));
    }
    expect(slug("Medir la cercanía")).toBe("medir-la-cercania");
    expect(screen.getByRole("heading", { name: "Demo en vivo en Doctiling, paso a paso", hidden: true })).toBeInTheDocument();
    const sec = extra.article[1];
    await userEvent.click(screen.getAllByRole("button", { name: `Ver en el video desde ${clock(sec.t)}` })[0]);
    await userEvent.click(screen.getByRole("button", { name: "Ver en el video principal →" }));
    expect(container.querySelector("iframe")!.getAttribute("src")).toContain(`&start=${sec.t}`);
  });

  it("every lesson has its written version, chapters and both transcripts", () => {
    for (const l of academy.lessons) {
      const x = getLessonExtra(l.id);
      expect(x, l.id).toBeDefined();
      expect(x!.article.length, l.id).toBeGreaterThan(1);
      expect(x!.tutorial.chapters.length, l.id).toBeGreaterThan(2);
      expect(x!.tutorial.transcript.length, l.id).toBeGreaterThan(20);
      expect(x!.demo.transcript.length, l.id).toBeGreaterThan(3);
      expect(x!.demoSteps.length, l.id).toBeGreaterThan(1);
      expect(x!.intro.length, `${l.id} intro`).toBeGreaterThan(0);
      expect(x!.image?.src, `${l.id} image`).toBe(`/img/lecciones/${l.id}.webp`);
      expect(x!.pitfalls.length, `${l.id} pitfalls`).toBeGreaterThanOrEqual(3);
      expect(x!.practice.length, `${l.id} practice`).toBeGreaterThanOrEqual(2);
      expect(x!.article.flatMap((s) => s.blocks).filter((b) => b.type === "mermaid").length, `${l.id} diagrams`).toBeGreaterThanOrEqual(2);
      for (const sec of x!.article) {
        expect(sec.text.length, `${l.id} › ${sec.title}`).toBeGreaterThan(0);
        // Written for reading: figures in digits, not as the voice said them.
        for (const p of sec.text) expect(p, `${l.id} › ${sec.title}`).not.toMatch(/\b(cero coma|uno coma|por ciento)\b/i);
      }
    }
  });

  it("every lesson links its tutorial and its annex", () => {
    for (const l of academy.lessons) {
      expect(l.videoId, l.id).toMatch(/^[A-Za-z0-9_-]{11}$/);
      expect(l.demoVideoId, l.id).toMatch(/^[A-Za-z0-9_-]{11}$/);
      expect(l.demoVideoId, l.id).not.toBe(l.videoId);
    }
  });

  it("with videoId shows a facade and inserts the youtube-nocookie iframe only on click", async () => {
    const lesson = academy.lessons.find((l) => l.id === first.id)!;
    const saved = [lesson.videoId, lesson.demoVideoId] as const;
    lesson.videoId = "dQw4w9WgXcQ";
    lesson.demoVideoId = null;
    try {
      const { container } = renderAt(`/lecciones/${first.id}`);
      expect(container.querySelector("iframe")).toBeNull();
      await userEvent.click(screen.getByRole("button", { name: /Reproducir video/ }));
      expect(container.querySelector("iframe")!.getAttribute("src")).toMatch(/^https:\/\/www\.youtube-nocookie\.com\/embed\/dQw4w9WgXcQ/);
    } finally {
      [lesson.videoId, lesson.demoVideoId] = saved;
    }
  });

  it("shares the lesson: copy link and each network's own share page with the lesson URL", async () => {
    renderAt(`/lecciones/${first.id}`);
    await userEvent.click(screen.getAllByRole("button", { name: "Compartir" })[0]);
    const menu = screen.getByRole("menu", { name: "Compartir" });
    const url = encodeURIComponent(`https://doctiling.academy/lecciones/${first.id}`);
    for (const n of ["LinkedIn", "X", "WhatsApp", "Facebook", "Correo"]) {
      expect(within(menu).getByRole("menuitem", { name: n }).getAttribute("href")).toContain(url);
    }
    expect(within(menu).getByRole("menuitem", { name: "Copiar enlace" })).toBeInTheDocument();
  });

  it("the mark button only appears once the tutorial is seen; before, a hint plays it", async () => {
    renderAt(`/lecciones/${first.id}`);
    expect(screen.queryByRole("button", { name: "Marcar como completada" })).toBeNull();
    expect(screen.getByTestId("watch-hint")).toHaveTextContent("cuando terminas el tutorial");
    await userEvent.click(screen.getByRole("button", { name: /Mira el tutorial para completarla/ }));
    expect(document.querySelector("iframe")).not.toBeNull();
  });

  it("marks (by watching) and unmarks the lesson as completed", async () => {
    renderAt(`/lecciones/${first.id}`);
    await watchTutorial();
    expect(readDone().has(first.id)).toBe(true);
    await userEvent.click(screen.getAllByRole("button", { name: /Completada/ })[0]);
    expect(readDone().has(first.id)).toBe(false);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).done).toEqual([]);
  });

  it("the written lesson is what a lesson opens on, and every way in leads to it", async () => {
    renderAt(`/lecciones/${first.id}`);
    // Default tab: the written lesson, with the product and the quiz after it.
    expect(screen.getByRole("tab", { name: /Lección escrita/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("heading", { name: "La lección, por escrito" })).toBeVisible();
    expect(screen.getByRole("link", { name: /Pruébalo en Doctiling/ })).toBeInTheDocument();
    // From the overview, the header button brings it back.
    await userEvent.click(screen.getByRole("tab", { name: "Resumen y repaso" }));
    expect(screen.getByRole("heading", { name: "Conceptos clave" })).toBeVisible();
    await userEvent.click(screen.getByRole("button", { name: /Leer la lección · \d+ min/ }));
    expect(screen.getByRole("tab", { name: /Lección escrita/ })).toHaveAttribute("aria-selected", "true");
    // …and so does the side panel.
    await userEvent.click(screen.getByRole("tab", { name: "Resumen y repaso" }));
    await userEvent.click(within(screen.getByRole("list", { name: "Videos de la lección" })).getByRole("button", { name: /Lección escrita/ }));
    expect(screen.getByRole("tab", { name: /Lección escrita/ })).toHaveAttribute("aria-selected", "true");
  });

  it("when the tutorial ends, besides the demo it offers the written lesson", async () => {
    renderAt(`/lecciones/${first.id}`);
    await userEvent.click(screen.getByRole("tab", { name: "Resumen y repaso" }));
    await watchTutorial();
    await userEvent.click(within(screen.getByRole("dialog", { name: "A continuación" })).getByRole("button", { name: /lee la lección escrita/ }));
    expect(screen.queryByRole("dialog", { name: "A continuación" })).toBeNull();
    expect(screen.getByRole("tab", { name: /Lección escrita/ })).toHaveAttribute("aria-selected", "true");
  });

  it("the quiz says whether the answer is right and why", async () => {
    renderAt(`/lecciones/${first.id}`);
    const q = first.quiz!;
    await userEvent.click(screen.getByRole("button", { name: q.options[q.answer] }));
    expect(screen.getByRole("status")).toHaveTextContent("¡Correcto!");
    expect(screen.getByRole("status")).toHaveTextContent(q.explanation);
  });

  it("links to the next lesson and to Doctiling with the lesson's UTM", () => {
    renderAt(`/lecciones/${first.id}`);
    expect(screen.getByRole("link", { name: /Siguiente/ })).toHaveAttribute("href", `/lecciones/${second.id}`);
    expect(screen.getByRole("link", { name: /Pruébalo en Doctiling/ }).getAttribute("href")).toContain(
      `utm_source=academy&utm_medium=lesson&utm_campaign=${first.id}`,
    );
  });
});

describe("timestamp preview in the written lesson", () => {
  it("resting on «▶ m:ss» opens a muted player from that second; a click opens it with sound; Esc closes", async () => {
    const { lessonsOf, pathways } = await import("../src/content");
    const { getLessonExtra, clock } = await import("../src/lessonExtra");
    const l = lessonsOf(pathways[0]).find((x) => x.videoId && getLessonExtra(x.id))!;
    const sec = getLessonExtra(l.id)!.article.find((s) => s.t > 0)!;
    renderAt(`/lecciones/${l.id}`);
    const link = screen.getAllByRole("button", { name: `Ver en el video desde ${clock(sec.t)}` })[0];
    await userEvent.hover(link);
    const card = await screen.findByRole("dialog", { name: `Vista previa del video desde ${clock(sec.t)}` }, { timeout: 2000 });
    const src = card.querySelector("iframe")!.getAttribute("src")!;
    expect(src).toContain(`/embed/${l.videoId}?`);
    expect(src).toContain("mute=1");
    expect(src).toContain("controls=0");
    expect(screen.getByRole("button", { name: "Pausar" })).toBeInTheDocument();
    expect(src).toContain(`start=${Math.floor(sec.t)}`);
    expect(screen.getByRole("button", { name: "🔊 Sin sonido · activar" })).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog", { name: /Vista previa del video/ })).toBeNull();
    await userEvent.click(link);
    const loud = await screen.findByRole("dialog", { name: `Vista previa del video desde ${clock(sec.t)}` });
    expect(loud.querySelector("iframe")!.getAttribute("src")).toContain("mute=0");
    expect(screen.getByRole("button", { name: "🔇 Silenciar" })).toBeInTheDocument();
  });
});
