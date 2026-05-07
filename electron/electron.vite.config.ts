import { defineConfig, externalizeDepsPlugin } from 'electron-vite';
import { loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { resolve } from 'node:path';

export default defineConfig(({ mode }) => {
  // Load .env / .env.local from the electron/ directory. We pull all VITE_*
  // vars and inject them into the main bundle via `define` — Vite would
  // otherwise only expose them to the renderer.
  const env = loadEnv(mode, resolve(__dirname), '');
  const mainDefine: Record<string, string> = {};
  for (const [k, v] of Object.entries(env)) {
    if (k.startsWith('VITE_')) {
      mainDefine[`process.env.${k}`] = JSON.stringify(v);
    }
  }

  return {
    main: {
      plugins: [externalizeDepsPlugin()],
      build: { outDir: 'out/main' },
      define: mainDefine,
    },
    preload: {
      plugins: [externalizeDepsPlugin()],
      build: { outDir: 'out/preload' },
    },
    renderer: {
      root: 'src/renderer',
      plugins: [react(), tailwindcss()],
      resolve: {
        alias: {
          '@renderer': resolve(__dirname, 'src/renderer/src'),
        },
      },
      build: {
        outDir: 'out/renderer',
        rollupOptions: {
          input: {
            index: resolve(__dirname, 'src/renderer/index.html'),
          },
        },
      },
    },
  };
});
