import { defineConfig } from "vitest/config";
import { loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { academyApi } from "./server/vite-plugin.js";

export default defineConfig(({ mode }) => ({
  // `/api/*` locally (dev + preview); in Vercel the same handler runs as functions in api/.
  plugins: [react(), tailwindcss(), academyApi({ ...process.env, ...loadEnv(mode, process.cwd(), "") })],
  test: {
    environment: "jsdom",
    setupFiles: ["tests/setup.ts"],
    include: ["tests/**/*.test.{ts,tsx}"],
  },
}));
