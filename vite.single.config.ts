// One self-contained HTML file that runs by double-click (file://). Audio in src/audio/assets is inlined too.
import { defineConfig } from 'vite'; import { viteSingleFile } from 'vite-plugin-singlefile';
export default defineConfig({ base: './', plugins: [viteSingleFile()], build: { target: 'es2022', outDir: 'dist', emptyOutDir: true, assetsInlineLimit: 1e9, cssCodeSplit: false, chunkSizeWarningLimit: 1e6 } });
