import { defineConfig } from 'vitest/config'

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    passWithNoTests: true,
    projects: [
      { extends: true, test: { name: 'unit', include: ['source/**/*.spec.{ts,tsx}'] } },
      { extends: true, test: { name: 'e2e', include: ['testing/**/*.e2e.ts'] } },
      { extends: true, test: { name: 'secure', include: ['secure/**/*.{spec,e2e}.ts'] } },
    ],
    coverage: {
      provider: 'istanbul',
      include: ['source/**/*.{ts,tsx}'],
      exclude: ['source/**/*.spec.{ts,tsx}'],
    },
  },
})
