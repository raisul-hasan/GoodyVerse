import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { conditions: ["react-server"] },
  ssr: { resolve: { conditions: ["react-server"] } },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts"],
    // Resolve the package's actual server export, retaining the build-time client guard.
    server: { deps: { inline: ["server-only"] } },
  },
});
