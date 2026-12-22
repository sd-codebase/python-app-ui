import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { socialPosts } from './social/plugin';

export default defineConfig({
  plugins: [react(), socialPosts()],
  resolve: {
    // the social post images reuse the website's question renderer
    dedupe: ['react', 'react-dom', 'antd'],
    alias: {
      '@web': path.resolve(__dirname, '../web'),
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
  server: {
    port: 3050,
    fs: { allow: ['..'] },
    proxy: {
      '/api': {
        target: 'http://localhost:8050',
        changeOrigin: true,
      },
    },
  },
});
