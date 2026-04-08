export default class Microphone {
  #stream = null
  #context = null
  #worklet = null
  #source = null
  #buffer = new Int16Array(0)

  onAudio = _buffer => {}

  constructor() {
  }

  async permission() {
    this.#stream = await navigator.mediaDevices.getUserMedia({audio: true})
  }

  async startRecording() {
    if (! this.#stream) this.#stream = await this.permission()

    this.#context = new AudioContext({
      sampleRate: 16000,
      latencyHint: 'balanced'
    })

    this.#source = this.#context.createMediaStreamSource(this.#stream)

    await this.#context.audioWorklet.addModule('audio-processor.js')

    this.#worklet = new AudioWorkletNode(this.#context, 'audio-processor')

    this.#source.connect(this.#worklet)
    this.#worklet.connect(this.#context.destination)

    this.#worklet.port.onmessage = (event) => {
      const data = new Int16Array(event.data.audio_data)

      const tmp = new Int16Array(this.#buffer.length + data.length)
      tmp.set(this.#buffer, 0)
      tmp.set(data, this.#buffer.length)
      this.#buffer = tmp

      const duration = (this.#buffer.length / this.#context.sampleRate) * 1000

      if (duration >= 100) {
        const nbSamples = Math.floor(this.#context.sampleRate * 0.1)
        const buffer = new Uint8Array(this.#buffer.subarray(0, nbSamples).buffer)
        this.#buffer = this.#buffer.subarray(nbSamples)
        if (this.onAudio) this.onAudio(buffer)
      }
    }
  }

  stopRecording() {
    this.#stream?.getTracks().forEach((track) => track.stop())
    this.#context?.close()
    this.#buffer = new Int16Array(0)
  }
}
