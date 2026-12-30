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
    tinyasr: {
      label: 'TinyASR (local)',
      model: {
        speechUrl: 'https://huggingface.co/TelegramMessenger/TinyASR/resolve/0b8ad96c026b90e3d47e20fa2b3d7b0c87a68239/models/en-ru-uk.tzf.gz',
        vadUrl: 'https://huggingface.co/TelegramMessenger/TinyASR/resolve/0b8ad96c026b90e3d47e20fa2b3d7b0c87a68239/models/silero_vad.onnx.gz',
        language: 'en',
      },
    },
  },
}

export default config
