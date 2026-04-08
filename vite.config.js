import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import Config from './config'

export default defineConfig({
  plugins: [svelte()],
  server: {
    port: Config.port,
    strictPort: true
  },
})
