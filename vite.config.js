import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `npm run build:files` makes two self-contained HTML files that open from disk
// (no server): builds/aquarium.html (game) and builds/aquarium-zen.html
// (wallpaper; zen forced on, since Lively can't pass ?zen to a local file).
export default defineConfig(({ mode }) => ({
  plugins: mode === 'files' || mode === 'files-zen' ? [react(), viteSingleFile()] : [react()],
  define: { __FORCE_ZEN__: JSON.stringify(mode === 'files-zen') },
  build: mode === 'files' || mode === 'files-zen'
    ? { outDir: mode === 'files-zen' ? 'dist-zen' : 'dist-game', emptyOutDir: true }
    : {},
}))
