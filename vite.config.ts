import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig(({ command }) => ({
  // Project site: https://jacobArquiza.github.io/tally-prototype/
  base: command === 'build' ? '/tally-prototype/' : '/',
  plugins: [react()],
  server: {
    port: 5173,
    host: true,
    fs: { strict: false },
  },
}))
