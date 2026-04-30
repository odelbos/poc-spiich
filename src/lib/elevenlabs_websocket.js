import Config from '../../config'

const provider = Config.providers.elevenlabs

export default class ElevenLabsWebSocket {
  #sock = null

  onOpen = _event => {}
  onClose = _event => {}
  onMessage = _event => {}
  onError = _error => {}

  constructor() {
  }

  connect(token) {
    this.#sock = new WebSocket(this.#makeEndpoint(token))
    this.#sock.onopen = event => this.#internalOnOpen(event)
    this.#sock.onmessage = event => this.#internalOnMessage(event)
    this.#sock.onclose = event => this.#internalOnClose(event)
    this.#sock.onerror = error => this.#internalOnError(error)
  }

  isOpen() {
    return this.#sock?.readyState === WebSocket.OPEN
  }

  close() {
    if (this.isOpen()) this.#sock.close()
  }

  send(audioData) {
    if (!this.isOpen()) return
    let binary = ''
    const bytes = new Uint8Array(audioData)
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i])
    }
    const base64 = btoa(binary)
    this.#sock.send(JSON.stringify({
      message_type: 'input_audio_chunk',
      audio_base_64: base64,
      commit: false,
      sample_rate: 16000,
    }))
  }

  #makeEndpoint(token) {
    const base = provider.stream.websock
    const vad = provider.stream.vad || {}
    const modelId = provider.stream.modelId ? `&model_id=${provider.stream.modelId}` : ''
    const vadParams = [
      vad.silenceThresholdSecs != null ? `&vad_silence_threshold_secs=${vad.silenceThresholdSecs}` : '',
      vad.vadThreshold != null ? `&vad_threshold=${vad.vadThreshold}` : '',
      vad.minSpeechDurationMs != null ? `&min_speech_duration_ms=${vad.minSpeechDurationMs}` : '',
      vad.minSilenceDurationMs != null ? `&min_silence_duration_ms=${vad.minSilenceDurationMs}` : '',
    ].join('')
    return base + `/v1/speech-to-text/realtime?token=${token}&audio_format=pcm_16000${modelId}`
  }

  #internalOnOpen(event) {
    console.log('[ElevenLabs] Session open')
    this.onOpen(event)
  }

  #internalOnMessage(event) {
    let data = null
    if (event.data) data = JSON.parse(event.data)
    if (!data) return

    if (data.message_type === 'partial_transcript') {
      this.onMessage({ type: 'partial', text: data.text })
    }
    else if (data.message_type === 'committed_transcript') {
      this.onMessage({ type: 'final', text: data.text })
    }
    else if (data.message_type === 'session_started') {
      console.log('[ElevenLabs] Session started:', data.session_id)
    }
    else if (data.message_type === 'error' || data.message_type?.endsWith('_error')) {
      console.error('[ElevenLabs] Error:', data.error)
      this.onError(data)
    }
  }

  #internalOnClose(event) {
    console.log('[ElevenLabs] Session close')
    this.onClose(event)
  }

  #internalOnError(error) {
    console.log('[ElevenLabs] Error')
    console.log(error)
    this.onError(error)
  }
}
