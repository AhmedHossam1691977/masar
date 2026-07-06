// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, nitro (build-only using cloudflare as a default target),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  plugins: [
    {
      name: "strip-devtools-source-attrs",
      apply: "serve",
      enforce: "post",
      transform(code, id) {
        if (!/\.[cm]?[jt]sx?(?:\?|$)/.test(id) || !code.includes("data-tsd-source")) {
          return null;
        }

        return code
          .replace(/\sdata-tsd-source=(?:"[^"]*"|'[^']*'|\{[^}]*\})/g, "")
          .replace(/,\s*["']data-tsd-source["']\s*:\s*["'][^"']*["']/g, "")
          .replace(/["']data-tsd-source["']\s*:\s*["'][^"']*["']\s*,/g, "");
      },
    },
  ],
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
