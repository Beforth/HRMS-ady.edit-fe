import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'

// The React app is served from the root. In dev, the Django addresses below are passed to Django, so the browser sees
// ONE address and one login cookie, like production. Django runs on :8000.
const DJANGO = process.env.DJANGO_URL ?? 'http://localhost:8000'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': path.resolve(import.meta.dirname, 'src') } },
  server: {
    port: 5173,
    proxy: {
      // same list as src/lib/serverPath.ts
      '^/(api|static|media|pwa|ws|admin|intranet|audit-logs|settings/backup-restore)/': { target: DJANGO, ws: true },
      '^.*/(export|print|bulk-print|template|resume-download|additional-document-download)/?(\\?|$)': { target: DJANGO },
      '^/(sw\\.js|manifest\\.json)$': { target: DJANGO },
    },
  },
})
