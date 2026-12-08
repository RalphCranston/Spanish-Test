import { defineConfig } from 'vite';
import basicSsl from '@vitejs/plugin-basic-ssl';

const useHttp = process.env.SP_HTTP === '1';

export default defineConfig({
  base: './',
  plugins: useHttp ? [] : [basicSsl()],
  server: {
    host: true,
    port: useHttp ? 5174 : 5173,
    strictPort: true,
  },
  build: {
    target: 'es2022',
    outDir: 'dist',
  },
});
