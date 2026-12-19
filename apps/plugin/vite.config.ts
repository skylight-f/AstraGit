import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    modulePreload: false,
    cssCodeSplit: false,
    assetsInlineLimit: () => true,
    rolldownOptions: {
      output: { codeSplitting: false, entryFileNames: 'plugin.js', assetFileNames: 'plugin.[ext]' },
    },
  },
});
