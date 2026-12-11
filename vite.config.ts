import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // Absolute asset paths so nested pages like /research/<id> load /assets/... correctly.
  // The site is served from the domain root (oerc.ca) on GitHub Pages.
  base: '/',
  server: {
    port: 5174,
    strictPort: true,
  },
});
