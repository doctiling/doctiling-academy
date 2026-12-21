import { describe, expect, it } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAt } from "./render";
import { academy, lessonsOf, pathways } from "../src/content";
import { STORAGE_KEY, readDone } from "../src/progress";

const first = lessonsOf(pathways[0])[0];
const second = lessonsOf(pathways[0])[1];

describe("lesson page (US3)", () => {
  it("without videoId shows «Video en producción» and the rest of the lesson", () => {
    const lesson = academy.lessons.find((l) => l.id === first.id)!;
    const saved = [lesson.videoId, lesson.demoVideoId] as const;
    lesson.videoId = null;
    lesson.demoVideoId = null;
    try {
      renderAt(`/lecciones/${first.id}`);
      expect(screen.getByTestId("video-pending")).toBeInTheDocument();
      expect(screen.queryByText("Anexo: demo en Doctiling")).toBeNull();
      expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(first.title);
      expect(screen.getByText("Así lo hace Doctiling")).toBeInTheDocument();
      for (const c of first.concepts) expect(screen.getByText(c.term)).toBeInTheDocument();
    } finally {
      [lesson.videoId, lesson.demoVideoId] = saved;
    }
  });

  it("with demoVideoId shows the annex «demo en Doctiling» as a second facade", async () => {
    const lesson = academy.lessons.find((l) => l.id === first.id)!;
    const saved = [lesson.videoId, lesson.demoVideoId] as const;
    lesson.videoId = "dQw4w9WgXcQ";
    lesson.demoVideoId = "aBcDeFgHiJk";
    try {
      const { container } = renderAt(`/lecciones/${first.id}`);
      expect(screen.getByText("Anexo: demo en Doctiling")).toBeInTheDocument();
      const buttons = screen.getAllByRole("button", { name: /Reproducir video/ });
      expect(buttons).toHaveLength(2);
      await userEvent.click(buttons[1]);
      expect(container.querySelector("iframe")!.getAttribute("src")).toMatch(/embed\/aBcDeFgHiJk/);
    } finally {
      [lesson.videoId, lesson.demoVideoId] = saved;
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

  it("marks and unmarks the lesson as completed", async () => {
    renderAt(`/lecciones/${first.id}`);
    await userEvent.click(screen.getByRole("button", { name: "Marcar como completada" }));
    expect(readDone().has(first.id)).toBe(true);
    await userEvent.click(screen.getByRole("button", { name: /Completada/ }));
    expect(readDone().has(first.id)).toBe(false);
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).done).toEqual([]);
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
