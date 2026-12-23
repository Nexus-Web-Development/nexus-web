import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/**
 * Most of the team works on pages without the API running. Answer page reads
 * with an empty object then, so the site shows its starting copy instead of a
 * console full of 502 errors. Everything else still fails loudly.
 */
function startingCopy(proxy) {
  let told = false;
  proxy.on("error", (error, request, response) => {
    if (request.method !== "GET" || !request.url.startsWith("/api/pages/"))
      return;
    if (!told)
      console.warn("The API is not running. Pages show their starting copy.");
    told = true;
    response.writeHead(200, { "Content-Type": "application/json" });
    response.end("{}");
  });
}

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": { target: "http://127.0.0.1:8000", configure: startingCopy },
    },
  },
});
