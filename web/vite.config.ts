import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const base = env.VITE_BASE_PATH || '/';
  const proxyTarget = env.VITE_CMS_PROXY_TARGET || 'http://localhost:8000';

  return {
    base,
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, 'src'),
      },
    },
    build: {
      target: ['es2019', 'chrome79', 'safari13'],
      cssTarget: ['chrome79', 'safari13'],
    },
    server: {
      port: 5173,
      proxy: {
        '/api.php': {
          target: proxyTarget,
          changeOrigin: true,
        },
      },
    },
  };
});
