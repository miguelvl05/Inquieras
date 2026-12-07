import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig(({ command, mode }) => {
  // La página publicada debe saber dónde está la API (en Cloudflare: variable VITE_API_URL).
  // Sin esto intentaría llamar a localhost y no cargaría nada, así que mejor no construirla.
  if (command === 'build' && mode === 'production') {
    const url = loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL || ''
    if (!/^https:\/\/[^/]+[^/]$/.test(url))
      throw new Error(`VITE_API_URL debe ser la URL https del backend, sin "/" al final (llegó "${url}").`)
  }

  return {
    plugins: [react(), tailwindcss()],
    server: {
      host: '0.0.0.0',
      port: 5173,
      strictPort: true,
      // Necesario para que el hot reload funcione en Docker sobre Windows/macOS
      watch: {
        usePolling: true,
        interval: 300,
      },
    },
  }
})
