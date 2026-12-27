import { defineConfig } from 'vitest/config';
export default defineConfig({ resolve: { alias: [{ find: /^three$/, replacement: 'three/webgpu' }] }, test: { include: ['prove/unita/**/*.test.ts'], testTimeout: 120_000 } });
