import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'node:path';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      {
        find: '@opfico/ui/styles.css',
        replacement: path.resolve(__dirname, '../../packages/ui/src/styles/index.css'),
      },
      {
        find: '@opfico/ui',
        replacement: path.resolve(__dirname, '../../packages/ui/src/index.ts'),
      },
      {
        find: '@opfico/liquidity-domain',
        replacement: path.resolve(__dirname, '../../packages/liquidity-domain/src/index.ts'),
      },
      {
        find: '@opfico/lm-desk.css',
        replacement: path.resolve(__dirname, '../liquidity-manager/src/pages/dashboard.css'),
      },
    ],
  },
  optimizeDeps: {
    include: ['lucide-react'],
  },

  server: {
    host: '127.0.0.1',
    port: 5174,
  },
});
