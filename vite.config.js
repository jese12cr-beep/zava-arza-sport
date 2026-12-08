import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const repoSlug = process.env.GITHUB_REPOSITORY?.split('/')?.[1] || 'arza-sport-studio'

// https://vite.dev/config/
export default defineConfig({
  base: process.env.GITHUB_ACTIONS ? `/${repoSlug}/` : './',
  plugins: [
    react(),
    tailwindcss(),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three')) return 'vendor-three';
          if (id.includes('node_modules/react')) return 'vendor-react';
          if (
            id.includes('mexicoKitsData') ||
            id.includes('uclKitsData') ||
            id.includes('palette152')
          ) {
            return 'studio-catalog-data';
          }
        },
      },
    },
  },
  server: {
    host: true,
    watch: {
      ignored: ['**/rea-captures/**', '**/tools/**'],
    },
  },
})
