import { defineConfig } from 'vite';
// HMR off on purpose: many agents edit at once. Reload manually.
export default defineConfig({ base:'./', server:{ hmr:false, port:5199, strictPort:true, watch:{ ignored:['**/shots/**','**/dist/**'] } }, build:{ target:'es2022', assetsInlineLimit:0, chunkSizeWarningLimit:4000 } });
