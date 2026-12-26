import { resolve } from 'node:path';
import { defineConfig } from 'vite';

export default defineConfig({
  server: {
    port: 5173,
    open: false,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
    },
  },
  build: {
    target: 'esnext',
    outDir: 'dist',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        admin: resolve(__dirname, 'admin.html'),
        serviceWeb: resolve(__dirname, 'services/website-design-development.html'),
        service3d: resolve(__dirname, 'services/3d-website-development.html'),
        serviceEcommerce: resolve(__dirname, 'services/ecommerce-development.html'),
        serviceMarketingSeo: resolve(__dirname, 'services/digital-marketing-seo.html'),
        serviceAi: resolve(__dirname, 'services/ai-solutions.html'),
        serviceSoftware: resolve(__dirname, 'services/custom-software-development.html'),
        workNamo: resolve(__dirname, 'work/namo-hotels-travels.html'),
      },
    },
  },
});
