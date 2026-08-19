import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { loadViteConfig } from './src/config.js';

export default defineConfig(() => {
  const config = loadViteConfig();

  return {
    root: 'src',
    plugins: [react()],
    server: {
      host: config.frontend.host,
      port: config.frontend.port,
      proxy: {
        '/api': `http://localhost:${config.backend.port}`,
      },
    },
    build: {
      outDir: '../dist/client',
      emptyOutDir: true,
      chunkSizeWarningLimit: 600,
    },
  };
});
