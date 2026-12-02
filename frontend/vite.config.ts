import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// In development the website and the backend run on different ports. The browser only talks to this dev server,
// which forwards /api and /lc-api to the backend, so no CORS setup is needed locally.
// In production there is no proxy: set VITE_API_URL to the backend's address when you build (see .env.example).
export default defineConfig(({ mode }) => {
  const backend = loadEnv(mode, process.cwd(), "").BACKEND_URL || "http://localhost:4000";
  const proxy = { "/api": { target: backend, changeOrigin: true }, "/lc-api": { target: backend, changeOrigin: true } };
  return {
    plugins: [react()],
    // acorn and astring are only imported inside the JavaScript worker, so Vite would find them late, re-bundle them
    // and leave an already-open page with a worker that fails to load. Bundle them up front instead.
    optimizeDeps: { include: ["acorn", "astring"] },
    server: { proxy },
    preview: { proxy },
  };
});
