import { defineConfig } from 'vitest/config';
export default defineConfig({
  base: './',
  build: { target: 'es2020', cssTarget: 'chrome90' },
  preview: { host: "127.0.0.1", port: 4331, strictPort: true },
  test: { environment: 'node', include: ['tests/**/*.test.ts'], testTimeout: 60000 },
});
