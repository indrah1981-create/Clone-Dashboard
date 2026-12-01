import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'url';
import path from 'path';
import { defineConfig, loadEnv } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PLACEHOLDER_KEYS = new Set([
  '',
  'MY_GOOGLE_MAPS_API_KEY',
  'YOUR_API_KEY',
  'YOUR_GOOGLE_MAPS_API_KEY',
  'undefined',
  'null'
]);

function cleanEnvKey(val?: string): string {
  const trimmed = (val || '').trim();
  if (!trimmed || PLACEHOLDER_KEYS.has(trimmed)) return '';
  return trimmed;
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const resolvedMapsKey =
    cleanEnvKey(env.VITE_GOOGLE_MAPS_API_KEY) ||
    cleanEnvKey(process.env.VITE_GOOGLE_MAPS_API_KEY) ||
    cleanEnvKey(env.GOOGLE_MAPS_API_KEY) ||
    cleanEnvKey(process.env.GOOGLE_MAPS_API_KEY) ||
    cleanEnvKey(env.MAPS_API_KEY) ||
    cleanEnvKey(process.env.MAPS_API_KEY);

  return {
    plugins: [react(), tailwindcss()],
    define: resolvedMapsKey
      ? {
          'import.meta.env.VITE_GOOGLE_MAPS_API_KEY': JSON.stringify(resolvedMapsKey),
        }
      : {
          'import.meta.env.VITE_GOOGLE_MAPS_API_KEY': JSON.stringify(''),
        },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, './src'),
      },
    },
    server: {
      port: 3000,
      host: '0.0.0.0',
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      hmr: process.env.DISABLE_HMR !== 'true',
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
