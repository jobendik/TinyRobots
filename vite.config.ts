import { defineConfig } from 'vite';

// Relative base keeps asset URLs portable, so the production build works both
// at a domain root and under a GitHub Pages project sub-path
// (e.g. https://<user>.github.io/<repo>/) without hardcoding the repo name.
export default defineConfig({
  base: './',
  build: {
    target: 'es2021',
    outDir: 'dist',
    assetsDir: 'assets',
    sourcemap: false,
  },
  server: {
    host: true,
    open: true,
  },
});
