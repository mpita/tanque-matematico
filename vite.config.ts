import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  // GitHub Pages sirve el sitio en https://mpita.github.io/tanque-matematico/
  base: '/tanque-matematico/',
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
  },
});
