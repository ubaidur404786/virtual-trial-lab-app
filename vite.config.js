import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

// one self-contained HTML file: open it with a double click, or inside the notebook
export default defineConfig({
  plugins: [react(), viteSingleFile()],
  base: "./",
});
