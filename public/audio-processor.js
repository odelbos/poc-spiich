const MAX_16BIT_INT = 32767

class AudioProcessor extends AudioWorkletProcessor {
  process(inputs) {
    try {
      const input = inputs[0]
      if (! input) throw new Error('Cannot find input')
      const channel = input[0]
      if (! channel) throw new Error('Cannot get data channel')

      const float32Array = Float32Array.from(channel)
      const int16Array = Int16Array.from(
        float32Array.map((n) => n * MAX_16BIT_INT)
      )
      const buffer = int16Array.buffer
      this.port.postMessage({audio_data: buffer})
      return true
    }
    catch (error) {
      console.error(error)
      return false
    }
  }
}

registerProcessor('audio-processor', AudioProcessor)
