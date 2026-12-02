import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true,
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary'],
      include: ['src/audiology/**/*.ts', 'src/audio/**/*.ts', 'src/components/**/*.{ts,tsx}'],
      exclude: ['src/**/__tests__/**'],
      thresholds: {
        'src/audiology/**/*.ts': {
          lines: 85,
          functions: 85,
          statements: 85,
        },
      },
    },
  },
})
