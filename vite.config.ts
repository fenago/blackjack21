import { fileURLToPath, URL } from 'node:url'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Architecture: docs/architecture/overview.md, ADR 0001 (stack) and 0003 (worker).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
      '@data': fileURLToPath(new URL('./data', import.meta.url)),
    },
  },
  worker: {
    // Module workers: new Worker(new URL('./sim.worker.ts', import.meta.url), { type: 'module' })
    format: 'es',
  },
  build: {
    target: 'es2022',
  },
})
