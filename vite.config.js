import { defineConfig } from "vite";

// base "./" so dist/ works under a GitHub Pages sub-path.
// __BUILD__: build id, used as the service worker URL/cache name so each deploy replaces the old version.
export default defineConfig({ base: "./", define: { __BUILD__: JSON.stringify(Date.now().toString(36)) } });
