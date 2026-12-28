import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Three.js is most of the bundle, and the page is built around it
  build: { chunkSizeWarningLimit: 900 },
})
