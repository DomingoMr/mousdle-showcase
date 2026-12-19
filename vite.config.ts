import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { createLocalRankingMiddleware } from './dev/local-rankings';

export default defineConfig({
  plugins: [react(), {
    name: 'local-showcase-rankings',
    configureServer(server) { server.middlewares.use(createLocalRankingMiddleware()); },
    configurePreviewServer(server) { server.middlewares.use(createLocalRankingMiddleware()); },
  }],
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
  preview: { host: '127.0.0.1', port: 4173, strictPort: true },
});
