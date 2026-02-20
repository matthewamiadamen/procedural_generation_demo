import { defineConfig } from 'vite'

export default defineConfig({
  base: './', // important for preview / relative paths
  build: {
    outDir: 'dist',
    sourcemap: true, // helps debug preview builds
  }
})
