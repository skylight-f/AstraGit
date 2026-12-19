import { defineConfig } from 'vite';

export default defineConfig({
  base: './',
  build: {
    modulePreload: false,
    rolldownOptions: {
      output: { entryFileNames: 'plugin.js', assetFileNames: 'plugin.[ext]' },
    },
  },
});
