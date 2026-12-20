import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import { loadEnv } from "vite";

// Browser settings only. Keep the existing deployment names, but never
// expose an arbitrary REACT_APP_* or VITE_* variable to the browser.
const browserKeys = [
  "REACT_APP_API_URL",
  "REACT_APP_MESSENGER_API_KEY",
  "REACT_APP_TMDB_API_KEY",
  "REACT_APP_TMDB_MOVIE_URL",
  "REACT_APP_TMDB_SEARCH_URL",
  "REACT_APP_TMDB_SHOWS_SEARCH_URL",
  "REACT_APP_TMDB_SHOWS_URL",
  "REACT_APP_UPLOADCARE_PUBLIC_KEY",
  "REACT_APP_YTB_API_KEY",
  "REACT_APP_YTB_SEARCH_URL",
] as const;

export default defineConfig(({ mode }) => {
  const values = mode === "test" ? {} : loadEnv(mode, process.cwd(), "REACT_APP_");
  return {
    plugins: [react()],
    envPrefix: [],
    define: mode === "test" ? {} : Object.fromEntries(browserKeys.map((key) => [
      `import.meta.env.${key}`,
      JSON.stringify(values[key] ?? (key === "REACT_APP_API_URL" ? "/api" : "")),
    ])),
    test: { globals: true, environment: "jsdom", setupFiles: ["./src/setupTests.ts"] },
  };
});
