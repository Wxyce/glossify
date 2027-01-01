import crypto from "node:crypto";
import fs from "node:fs";
import { fileURLToPath, URL } from "node:url";
import zlib from "node:zlib";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

function readZip(buffer) {
  let eocd = -1;
  for (let i = buffer.length - 22; i >= 0; i -= 1) {
    if (buffer.readUInt32LE(i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd === -1) throw new Error("Invalid .lottie archive");

  const files = new Map();
  const count = buffer.readUInt16LE(eocd + 10);
  let offset = buffer.readUInt32LE(eocd + 16);

  for (let i = 0; i < count; i += 1) {
    if (buffer.readUInt32LE(offset) !== 0x02014b50) {
      throw new Error("Invalid .lottie central directory");
    }
    const method = buffer.readUInt16LE(offset + 10);
    const compressedSize = buffer.readUInt32LE(offset + 20);
    const nameLength = buffer.readUInt16LE(offset + 28);
    const extraLength = buffer.readUInt16LE(offset + 30);
    const commentLength = buffer.readUInt16LE(offset + 32);
    const localOffset = buffer.readUInt32LE(offset + 42);
    const name = buffer.toString(
      "utf8",
      offset + 46,
      offset + 46 + nameLength,
    );

    const localNameLength = buffer.readUInt16LE(localOffset + 26);
    const localExtraLength = buffer.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    const raw = buffer.subarray(dataStart, dataStart + compressedSize);

    if (method === 0) files.set(name, raw);
    else if (method === 8) files.set(name, zlib.inflateRawSync(raw));
    else throw new Error(`Unsupported .lottie compression method ${method}`);

    offset += 46 + nameLength + extraLength + commentLength;
  }

  return files;
}

// Lets the app import the animation JSON inside a .lottie archive directly.
function dotLottieAnimationPlugin() {
  return {
    name: "dotlottie-animation",
    enforce: "pre",
    load(id) {
      const queryIndex = id.indexOf("?");
      if (queryIndex === -1) return null;

      const file = id.slice(0, queryIndex);
      if (!file.endsWith(".lottie") || id.slice(queryIndex + 1) !== "animation")
        return null;

      this.addWatchFile(file);
      const files = readZip(fs.readFileSync(file));
      const manifest = JSON.parse(
        files.get("manifest.json")?.toString("utf8") ?? "{}",
      );
      const animationId =
        manifest.initial?.animation ?? manifest.animations?.[0]?.id;
      const preferredFile = animationId ? `a/${animationId}.json` : null;
      const animationFile =
        (preferredFile && files.has(preferredFile) ? preferredFile : null) ??
        [...files.keys()].find(
          (name) => name.startsWith("a/") && name.endsWith(".json"),
        );

      if (!animationFile) throw new Error(`No animation found in ${file}`);

      const animation = JSON.parse(files.get(animationFile).toString("utf8"));
      return `export default ${JSON.stringify(animation)};`;
    },
  };
}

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

      const scriptSources = ["'self'", "'wasm-unsafe-eval'", ...inlineScriptHashes];
      if (devServer) scriptSources.push("'unsafe-inline'");

      const csp = [
        "default-src 'self'",
        `script-src ${scriptSources.join(" ")}`,
        "worker-src 'self' blob:",
        "style-src 'self' 'unsafe-inline'",
        "img-src 'self' data: blob:",
        "font-src 'self' data:",
        "media-src 'self' blob:",
        `connect-src 'self' data:${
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
  plugins: [react(), tailwindcss(), cspPlugin(), dotLottieAnimationPlugin()],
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
