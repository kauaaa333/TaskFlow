import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    include: ['test/ui/**/*.test.jsx'],
    environment: 'jsdom',
    setupFiles: ['./test/ui/setup.js'],
  },
  server: {
    watch: {
      usePolling: true,
    },
  },
});
