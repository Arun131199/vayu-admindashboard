import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')

  if (mode === 'production') {
    const apiBaseUrl = env.VITE_API_BASE_URL?.trim()
    let apiUrl: URL

    try {
      if (!apiBaseUrl) throw new Error()
      apiUrl = new URL(apiBaseUrl)
    } catch {
      throw new Error('Production builds require VITE_API_BASE_URL to be an absolute HTTPS URL.')
    }

    const hostname = apiUrl.hostname.toLowerCase()
    const isLoopback =
      hostname === 'localhost' ||
      hostname.endsWith('.localhost') ||
      hostname.startsWith('127.') ||
      hostname === '::1' ||
      hostname === '[::1]'

    if (apiUrl.protocol !== 'https:' || isLoopback) {
      throw new Error('Production builds require VITE_API_BASE_URL to use HTTPS and a non-localhost host.')
    }
  }

  return {
    plugins: [react(),tailwindcss()],
  }
})
