import { defineConfig } from 'vite';
import { mainlandCatalog } from './cn-catalog.js';

// Libraries change far less often than the app: a chunk of their own stays
// cached across deploys. hls.js stays out of it, loaded only when needed.
const VENDOR = /node_modules[\\/](\.pnpm[\\/][^\\/]+[\\/]node_modules[\\/])?(three|d3-geo|d3-array|topojson-client)[\\/]/;

export default defineConfig({
  plugins: [mainlandCatalog()],
  base: './',
  build: { rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'vendor', test: VENDOR }] } } } },
  server: { host: '127.0.0.1', port: 5199, strictPort: true },
  preview: { host: '127.0.0.1', port: 5198, strictPort: true, allowedHosts: ['.trycloudflare.com'] },
});
