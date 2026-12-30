import Config from '../../config'

const provider = Config.providers.tinyasr

export default class TinyASR {
  #worker = null
  #ready = false

  onOpen = () => {}
  onClose = () => {}
  onMessage = _event => {}
  onError = _error => {}
  onProgress = _percent => {}

  connect() {
    this.#worker = new Worker(new URL('./tinyasr_worker.js', import.meta.url), { type: 'module' })
    this.#worker.onmessage = event => this.#internalOnMessage(event.data)
    this.#worker.onerror = event => this.#internalOnError(event.message)
    this.#worker.postMessage({ type: 'open', ...provider.model })
  }

  isOpen() {
    return this.#ready
  }

  close() {
    if (this.#worker === null) return
    // terminate() does not cancel the messages already sent by the worker.
    this.#worker.onmessage = null
    this.#worker.terminate()
    this.#worker = null
    this.#ready = false
    console.log('[TinyASR] Session close')
    this.onClose()
  }

  send(audioData) {
    if (this.isOpen()) this.#worker.postMessage({ type: 'audio', audioData })
  }

  #internalOnMessage(data) {
    if (data.type === 'open') {
      console.log('[TinyASR] Session open')
      this.#ready = true
      this.onOpen()
    }
    else if (data.type === 'progress') {
      this.onProgress(data.percent)
    }
    else if (data.type === 'error') {
      this.#internalOnError(data.error)
    }
    else {
      this.onMessage(data)
    }
  }

  #internalOnError(error) {
    console.error('[TinyASR] Error:', error)
    this.onError(error)
  }
}
