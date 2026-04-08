import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import express from 'express'
import Config from './config'

async function getToken(expires) {
  const url = Config.api.url + `token?expires_in_seconds=${expires}`
  let response = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: Config.api.key,
    },
  })

  if (response.status == 200) {
    const data = await response.json()
    return data.token
  }
  else {
    return null
  }
}

// -----

const app = express()

app.get('/token', async (req, res) => {
  let token = await getToken(60)
  res.json({token});
})

function server() {
  return {
    name: 'server-token-route',
    configureServer(server) {
      server.middlewares.use(app)
    }
  }
}

// -----

export default defineConfig({
  plugins: [svelte(), server()],
  server: {
    port: Config.port,
    strictPort: true
  },
})
