import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://ramseskamanda.github.io',
  base: '/roadto2k',
  // Pieces stay separate files, so a visitor only downloads the set they use.
  vite: { build: { assetsInlineLimit: (file) => (file.endsWith('.svg') ? false : undefined) } },
  devToolbar: { enabled: false },
});
