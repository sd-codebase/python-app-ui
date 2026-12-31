import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
      '@components': path.resolve(__dirname, './src/components'),
      '@pages': path.resolve(__dirname, './src/pages'),
      '@hooks': path.resolve(__dirname, './src/hooks'),
      '@services': path.resolve(__dirname, './src/services'),
      '@stores': path.resolve(__dirname, './src/stores'),
      '@utils': path.resolve(__dirname, './src/utils'),
      '@app-types': path.resolve(__dirname, './src/types'),
      '@config': path.resolve(__dirname, './src/config'),
      '@providers': path.resolve(__dirname, './src/providers'),
      '@routes': path.resolve(__dirname, './src/routes'),
    },
  },
  build: {
    // hub.html is the admin dashboard; index.html is the older admin app
    rollupOptions: { input: { main: path.resolve(__dirname, 'index.html'), hub: path.resolve(__dirname, 'hub.html') } },
  },
  server: {
    port: 3050,
    proxy: {
      // The admin dashboard shows a question with the live renderer, which refuses to be framed by another site
      '/api/render': { target: 'https://entrancemocktest.in', changeOrigin: true },
      '/_next': { target: 'https://entrancemocktest.in', changeOrigin: true },
      '/entranceexampracticezone': {
        target: 'https://entrancemocktest.in',
        changeOrigin: true,
        configure: (proxy) => proxy.on('proxyRes', (res) => { delete res.headers['x-frame-options']; }),
      },
      '/api': {
        target: 'http://localhost:8050',
        changeOrigin: true,
      },
    },
  },
});
