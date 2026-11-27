import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { wineHtml } from './shareHtml'

/** Emits dist/wine.html from the finished index.html, for the itaste.wine host */
function wineIndex(): Plugin {
  return {
    name: 'wine-index',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const index = bundle['index.html']
      if (index?.type !== 'asset') {
        throw new Error('wine.html: index.html missing from the bundle')
      }
      this.emitFile({ type: 'asset', fileName: 'wine.html', source: wineHtml(String(index.source)) })
    },
  }
}

export default defineConfig(({ mode }) => {
  // Account calls go to /api on the site itself so the session cookie is first party; Caddy does this in production
  const api = loadEnv(mode, '.', '').VITE_API_URL || 'http://localhost:5082'
  return {
    plugins: [react(), tailwindcss(), wineIndex()],
    server: { proxy: { '/api': { target: api, changeOrigin: true } } },
  }
})
