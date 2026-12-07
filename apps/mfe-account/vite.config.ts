import { defineConfig } from 'vitest/config';

const PORT = 5176;

/** Lit usa Shadow DOM: los estilos viajan dentro del JS, no se genera CSS aparte. */
export default defineConfig(({ mode }) => ({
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
    },
  },
  server: { port: PORT, strictPort: true, cors: true },
  preview: {
    port: PORT,
    strictPort: true,
    cors: true,
    headers: { 'Cache-Control': 'no-store' },
  },
  test: { environment: 'happy-dom' },
}));
