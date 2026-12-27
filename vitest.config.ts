import { defineConfig } from 'vitest/config';
export default defineConfig({ resolve: { alias: [{ find: /^three$/, replacement: 'three/webgpu' }] }, test: { include: ['test/unita/**/*.test.ts'], testTimeout: 280_000 } });
