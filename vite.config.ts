import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { projectPages } from './build/projectPages.ts'

// https://vite.dev/config/
export default defineConfig({
  base: '/My_Portfolio/',
  plugins: [react(), projectPages()],
  optimizeDeps: {
    include: ['three'],
  },
})
