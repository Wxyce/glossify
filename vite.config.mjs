import crypto from "node:crypto";
import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

function cspPlugin() {
  return {
    name: "inject-csp",
    transformIndexHtml(html, ctx) {
      const devServer = Boolean(ctx.server);

      //the inline theme script needs a hash in production, where inline
      //scripts are not otherwise allowed
      const inlineScriptHashes = devServer
        ? []
        : [
            ...html.matchAll(
              /<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi,
            ),
          ].map(
            (match) =>
              `'sha256-${crypto
                .createHash("sha256")
                .update(match[1])
                .digest("base64")}'`,
          );

      const scriptSources = ["'self'", ...inlineScriptHashes];
      if (devServer) scriptSources.push("'unsafe-inline'");

      const csp = [
        "default-src 'self'",
        `script-src ${scriptSources.join(" ")}`,
        "worker-src 'self' blob:",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:",
        "font-src 'self' data:",
        "media-src 'self' blob:",
        `connect-src 'self'${
          devServer ? " http://127.0.0.1:5173 ws://127.0.0.1:5173" : ""
        }`,
        "object-src 'none'",
        "frame-src 'none'",
        "base-uri 'none'",
        "form-action 'none'",
      ].join("; ");

      return {
        html,
        tags: [
          {
            tag: "meta",
            attrs: {
              "http-equiv": "Content-Security-Policy",
              content: csp,
            },
            injectTo: "head-prepend",
          },
        ],
      };
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss(), cspPlugin()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
  },
});
