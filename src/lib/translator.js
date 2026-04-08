export default class Translator {
  #translator = null
  onProgress = (_percent) => {}

  constructor() {
  }

  static isAvailable() {
    return window.Translator !== undefined
  }

  isReady() {
    return this.#translator !== null
  }

  async create(source, target) {
    if (! Translator.isAvailable()) throw "Translator not available"
    this.#translator = null
    let onProgress = this.onProgress
    this.#translator = await window.Translator.create({
      sourceLanguage: source,
      targetLanguage: target,
      monitor(m) {
        m.addEventListener("downloadprogress", (e) => {
          let percent = Math.round((e.loaded / e.total) * 100)
          if (percent != 0) onProgress(percent)
        });
      },
    })
  }

  sourceLanguage() {
    return this.#translator?.sourceLanguage
  }

  targetLanguage() {
    return this.#translator?.targetLanguage
  }

  async translate(text, cb) {
    if (this.#translator === null) return
    const tr = await this.#translator.translate(text)
    if (cb) cb(tr)
    return tr
  }

  static languages() {
    return [
      { code: "fr", name: "French" },
      { code: "de", name: "German" },
      { code: "el", name: "Greek" },
      { code: "it", name: "Italian" },
      { code: "pt", name: "Portuguese" },
      { code: "ru", name: "Russian" },
      { code: "es", name: "Spanish" },
      { code: "zh", name: "Chinese" },
    ]
  }
}
