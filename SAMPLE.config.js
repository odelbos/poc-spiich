const config = {
  port: 7766,
  providers: {
    assemblyai: {
      label: 'AssemblyAI',
      api: {
        url: 'https://streaming.assemblyai.com/v3/',
        key: '--YOUR-ASSEMBLYAI-API-KEY--',
      },
      stream: {
        websock: 'wss://streaming.assemblyai.com/v3/',
        turnDetection: {
          endOfTurnConfidenceThreshold: 0.7,
          minTurnSilence: 800,
          maxTurnSilence: 3600,
        },
      },
    },
    elevenlabs: {
      label: 'ElevenLabs',
      api: {
        url: 'https://api.elevenlabs.io',
        key: '--YOUR-ELEVENLABS-API-KEY--',
      },
      stream: {
        websock: 'wss://api.elevenlabs.io',
        modelId: 'scribe_v2_realtime',
        vad: {
          silenceThresholdSecs: 2.0,
          minSpeechDurationMs: 200,
          minSilenceDurationMs: 500,
        },
      },
    },
  },
}

export default config
