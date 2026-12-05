import { defineConfig } from 'vite';
import { mainlandCatalog } from './cn-catalog.js';

export default defineConfig({
  plugins: [mainlandCatalog()],
  base: './',
  server: { host: '127.0.0.1', port: 5199, strictPort: true },
  preview: { host: '127.0.0.1', port: 5198, strictPort: true, allowedHosts: ['.trycloudflare.com'] },
});
