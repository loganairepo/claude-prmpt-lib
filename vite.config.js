import { defineConfig } from 'vite';

export default defineConfig({
  // Relative asset paths so the build works at https://<user>.github.io/<repo>/
  // without hard-coding the repo name.
  base: './',
  test: {
    environment: 'node',
    include: ['tests/**/*.test.js'],
  },
});
