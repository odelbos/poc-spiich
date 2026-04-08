const config = {
  port: 7766,
  api: {
    url: 'https://streaming.assemblyai.com/v3/',
    key: '--YOUR-ASSEMBLY-AI-API-KEY--',
  },
  stream: {
    websock: 'wss://streaming.assemblyai.com/v3/',
  },
}

export default config
