import { defineConfig } from 'vitest/config';
import vue from '@vitejs/plugin-vue';

const PORT = 5174;

/**
 * Se compila como librería ES (remoteEntry.js + remoteEntry.css).
 * El framework se empaqueta dentro del remoto: el MFE es autónomo y desplegable por separado.
 */
export default defineConfig(({ mode }) => ({
  plugins: [vue()],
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
  server: { port: PORT, strictPort: true, cors: true },
  preview: {
    port: PORT,
    strictPort: true,
    cors: true,
    headers: { 'Cache-Control': 'no-store' },
  },
  test: { environment: 'happy-dom' },
}));
