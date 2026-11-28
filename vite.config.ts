import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: {
      // Development traffic still goes through the public Gateway, never service ports.
      '/api': { target: 'http://localhost:8080', changeOrigin: true },
    },
  },
});
