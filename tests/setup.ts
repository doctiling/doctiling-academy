import "@testing-library/jest-dom/vitest";
import { afterEach } from "vitest";
import { cleanup } from "@testing-library/react";

afterEach(() => {
  cleanup();
  localStorage.clear();
});

// jsdom does not implement scrolling; the app scrolls to top on navigation.
window.scrollTo = (() => {}) as typeof window.scrollTo;
