import Config from '../../config'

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
    return this.#sock.readyState === WebSocket.OPEN
  }

  close() {
    if (this.isOpen()) this.#sock.close()
  }

  send(data) {
    this.#sock.send(data)
  }

  #makeEndpoint(token) {
    const endpoint = Config.stream.websock
    return endpoint + `ws?sample_rate=16000&formatted_finals=true&token=${token}`
  }

  #internalOnOpen(event) {
    console.log('[Socket] Open')
    this.onOpen(event)
  }

  #internalOnMessage(event) {
    let data = null
    if (event.data) data = JSON.parse(event.data)
    this.onMessage(data)
  }

  #internalOnClose(event) {
    console.log('[Socket] Close')
    console.log(event)
    this.onClose(event)
  }

  #internalOnError(error) {
    console.log('[Socket] Error')
    console.log(error)
    this.onError(error)
  }
}
