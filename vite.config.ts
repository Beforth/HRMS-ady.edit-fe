import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

// The React app lives under /app/. In dev, everything else (the classic Django pages, /api/, /static/, /media/,
// websockets) is passed straight to Django, so the browser sees ONE address and one login cookie, exactly like
// production. Django runs on :8000 (the dev server you already have running).
const DJANGO = process.env.DJANGO_URL ?? 'http://localhost:8000'

export default defineConfig({
  base: '/app/',
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  server: {
    port: 5173,
    proxy: {
      '^/(?!app(/|$)).*': { target: DJANGO, ws: true },
    },
  },
})
