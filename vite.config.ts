import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
// In development the API server (npm run dev:api) runs on :8787 and Vite forwards /api to it, so the storefront,
// the admin panel and the API share one origin, just as they do in production.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: { '/api': { target: `http://localhost:${process.env.API_PORT ?? 8787}`, changeOrigin: false } },
  },
})
