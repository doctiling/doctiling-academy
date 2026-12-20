import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

// API tests run in the node environment (no DOM).
if (typeof window !== "undefined") {
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });
  // jsdom does not implement scrolling; the app scrolls to top on navigation.
  window.scrollTo = (() => {}) as typeof window.scrollTo;
}
