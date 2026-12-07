import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';

const PORT = 5175;

export default defineConfig(({ mode }) => ({
  plugins: [svelte()],
  define: {
    'process.env.NODE_ENV': JSON.stringify(mode === 'development' ? 'development' : 'production'),
  },
  build: {
    target: 'es2022',
    sourcemap: true,
    lib: {
      entry: 'src/remoteEntry.ts',
      formats: ['es'],
      fileName: () => 'remoteEntry.js',
      cssFileName: 'remoteEntry',
    },
  },
  resolve: process.env.VITEST ? { conditions: ['browser'] } : undefined,
  server: { port: PORT, strictPort: true, cors: true },
  preview: {
    port: PORT,
    strictPort: true,
    cors: true,
    headers: { 'Cache-Control': 'no-store' },
  },
  test: { environment: 'happy-dom' },
}));
