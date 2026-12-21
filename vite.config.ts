import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { readFileSync, writeFileSync } from 'node:fs';
import { defineConfig, loadEnv, type UserConfig } from 'vite';

import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

import { repositoryStars } from './scripts/github-stars.mjs';
import { TEXT_PREVIEW_ROUTES } from './scripts/text-preview-bridge.mjs';

export default defineConfig(async ({ mode, command }): Promise<UserConfig> => {
  const env = loadEnv(mode, '.', '');
  return {
    base: '/',
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'steacode-preview-catalog-route',
        apply: 'build',
        closeBundle() {
          // Preserve the exact checked-in Pages invocation manifest on main.
          const branch = process.env.CF_PAGES_BRANCH;
          if (process.env.CF_PAGES !== '1' || !branch || branch === 'main') return;
          const routesPath = path.join(__dirname, 'dist', '_routes.json');
          const routes = JSON.parse(readFileSync(routesPath, 'utf8'));
          for (const route of ['/api/stea-code/catalog', ...TEXT_PREVIEW_ROUTES]) {
            if (!routes.include.includes(route)) routes.include.push(route);
          }
          writeFileSync(routesPath, JSON.stringify(routes, null, 2) + '\n');
        }
      },
    ],
    define: {
      'import.meta.env.STEACODE_STARS': JSON.stringify(command === 'build' ? await repositoryStars() : null),
      'process.env.GEMINI_API_KEY': JSON.stringify(process.env.GEMINI_API_KEY || null),
      'process.env.API_KEY': JSON.stringify(process.env.API_KEY || null),
      'process.env.SPORTS_API_KEY': JSON.stringify(process.env.SPORTS_API_KEY || null),
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      outDir: 'dist',
      emptyOutDir: true,
      sourcemap: false,
      minify: 'esbuild',
      reportCompressedSize: false,
      cssCodeSplit: true,
      chunkSizeWarningLimit: 5000
    },
    server: {
      // Required for local verification of the production Classroom host.
      allowedHosts: ['classroom.stea.africa', 'stea.africa'],
      hmr: false,
      watch: {
        ignored: ['**/node_modules/**', '**/dist/**', '**/build/**', '**/.firebase/**'],
      },
      proxy: {
        // Local preview: point /api at the live Worker so the catalog loads.
        // Set VITE_API_PROXY=https://steacode.com when running `npm run dev`.
        '/api': env.VITE_API_PROXY
          ? { target: env.VITE_API_PROXY, changeOrigin: true, secure: true }
          : 'http://localhost:3000',
        '/ws': { target: 'http://localhost:3000', ws: true },
      },
    },
  };
});
