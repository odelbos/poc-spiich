import { defineConfig } from 'vite'
import { svelte } from '@sveltejs/vite-plugin-svelte'
import express from 'express'
import Config from './config'

const providers = Config.providers

async function getAssemblyAIToken(expires) {
  const url = providers.assemblyai.api.url + `token?expires_in_seconds=${expires}`
  let response = await fetch(url, {
    method: 'GET',
    headers: {
      Authorization: providers.assemblyai.api.key,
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

async function getElevenLabsToken() {
  const url = providers.elevenlabs.api.url + '/v1/single-use-token/realtime_scribe'
  let response = await fetch(url, {
    method: 'POST',
    headers: {
      'xi-api-key': providers.elevenlabs.api.key,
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

app.get('/token/assemblyai', async (_req, res) => {
  let token = await getAssemblyAIToken(60)
  res.json({ token })
})

app.get('/token/elevenlabs', async (_req, res) => {
  let token = await getElevenLabsToken()
  res.json({ token })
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
