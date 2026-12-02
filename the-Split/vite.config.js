import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// /noaa/... is forwarded to NOAA's servers, so the browser doesn't block the request.
// On the live site, vercel.json does the same job.
const noaaProxy = {
  '/noaa': {
    target: 'https://www.ncei.noaa.gov',
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/noaa/, ''),
  },
}

export default defineConfig({
  plugins: [react()],
  server: { proxy: noaaProxy },
  preview: { proxy: noaaProxy },
})
