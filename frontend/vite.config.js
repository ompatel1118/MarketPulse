import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  if (command === 'build' && mode === 'production') {
    const { VITE_API_URL: apiUrl } = loadEnv(mode, process.cwd(), '')
    let apiOrigin
    try {
      apiOrigin = new URL(apiUrl)
    } catch {
      throw new Error('Production builds require VITE_API_URL to be a valid HTTPS API origin.')
    }

    const localHost = ['localhost', '127.0.0.1', '::1', '[::1]'].includes(apiOrigin.hostname.toLowerCase())
      || apiOrigin.hostname.toLowerCase().endsWith('.localhost')
    if (apiOrigin.protocol !== 'https:' || apiOrigin.username || apiOrigin.password || apiOrigin.pathname !== '/' || apiOrigin.search || apiOrigin.hash || localHost) {
      throw new Error('Production builds require VITE_API_URL to be a non-local HTTPS API origin without a path or credentials.')
    }
  }

  return { plugins: [react(), tailwindcss()] }
})
