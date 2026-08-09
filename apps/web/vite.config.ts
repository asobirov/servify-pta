import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import { defineConfig } from "vite";
import tsConfigPaths from "vite-tsconfig-paths";

const isCloudflareBuild = process.env.SERVIFY_DEPLOY_TARGET === "cloudflare";

export default defineConfig({
  plugins: isCloudflareBuild
    ? [
        tsConfigPaths(),
        tailwindcss(),
        cloudflare({ inspectorPort: 9236, viteEnvironment: { name: "ssr" } }),
        tanstackStart(),
        viteReact(),
      ]
    : [
        tsConfigPaths(),
        tailwindcss(),
        tanstackStart(),
        nitro({
          preset: process.env.VERCEL ? "vercel" : "bun",
        }),
        viteReact(),
      ],
  server: {
    port: 3001,
  },
});
