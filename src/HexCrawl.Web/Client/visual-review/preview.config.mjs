import { defineConfig } from "vite";
export default defineConfig({
    build: {
        target: "esnext",
        outDir: "visual-review/out-preview",
        emptyOutDir: true,
        rollupOptions: { input: "visual-review/phase15.html" }
    }
});
