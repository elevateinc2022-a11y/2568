import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, (process as any).cwd(), '');
  return {
    plugins: [react()],
    // Absolute asset paths so nested pages like /research/<id> load /assets/... correctly.
    // The site is served from the domain root (oerc.ca) on GitHub Pages.
    base: '/',
    define: {
      // This ensures process.env.API_KEY works in the frontend code
      'process.env.API_KEY': JSON.stringify(env.API_KEY)
    },
    server: {
      port: 5174,
      strictPort: true,
    },
  };
});