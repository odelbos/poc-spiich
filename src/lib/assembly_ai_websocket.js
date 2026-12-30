import Config from '../../config'

const provider = Config.providers.assemblyai

export default class AssemblyAIWebSocket {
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
    if (this.isOpen()) {
      this.#sock.send(JSON.stringify({ type: 'Terminate' }))
      this.#sock.close()
    }
  }

  send(data) {
    if (this.isOpen()) this.#sock.send(data)
  }

  #makeEndpoint(token) {
    const endpoint = provider.stream.websock
    const td = provider.stream.turnDetection || {}
    const tdParams = [
      td.endOfTurnConfidenceThreshold != null ? `&end_of_turn_confidence_threshold=${td.endOfTurnConfidenceThreshold}` : '',
      td.minTurnSilence != null ? `&min_turn_silence=${td.minTurnSilence}` : '',
      td.maxTurnSilence != null ? `&max_turn_silence=${td.maxTurnSilence}` : '',
    ].join('')
    return endpoint + `ws?sample_rate=16000&formatted_finals=true&token=${token}${tdParams}`
  }

  #internalOnOpen(event) {
    console.log('[AssemblyAI] Session open')
    this.onOpen(event)
  }

  #internalOnMessage(event) {
    let data = null
    if (event.data) data = JSON.parse(event.data)
    if (data && data.type === 'Turn') {
      this.onMessage({
        type: data.end_of_turn ? 'final' : 'partial',
        text: data.transcript,
      })
    }
  }

  #internalOnClose(event) {
    console.log('[AssemblyAI] Session close')
    this.onClose(event)
  }

  #internalOnError(error) {
    console.log('[AssemblyAI] Error')
    console.log(error)
    this.onError(error)
  }
}
