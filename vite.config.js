import { defineConfig } from 'vite'

export default defineConfig({
  root: '.',
  // Relative base: the site is served from a subpath (/governed/), so absolute
  // /assets/ URLs would 404. './' works at any path.
  base: './',
  // Only static/ is copied verbatim (robots.txt, sitemap.xml, GSC verification
  // file). public/geo is dead — the geo JSON is imported from src/data/geo.
  publicDir: 'static',
  build: {
    outDir: 'docs',
    emptyOutDir: true
  },
  server: {
    port: 4444,
    open: true
  }
})
