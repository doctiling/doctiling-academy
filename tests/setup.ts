import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";
import { primeLessonExtras, type LessonExtra } from "../src/lessonExtra";

// Pages read each lesson's written version synchronously in tests (the browser loads it per lesson).
primeLessonExtras(Object.values(import.meta.glob<LessonExtra>("../content/lecciones/*.json", { eager: true, import: "default" })));

// API tests run in the node environment (no DOM).
if (typeof window !== "undefined") {
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });
  // jsdom does not implement scrolling; the app scrolls to top on navigation.
  window.scrollTo = (() => {}) as typeof window.scrollTo;
}
