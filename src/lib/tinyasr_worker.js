import wasmUrl from '../vendor/tinyasr/tinyasr.wasm?url'

const CACHE_NAME = 'tinyasr'
const GREEDY_BEAM = 1
const ERROR_SIZE = 512

let wasm = null
let session = 0
let lastPartial = ''

// -----

async function download(url, onProgress) {
  const response = await fetch(url)
  if (! response.ok) throw new Error(`Cannot download ${url} (${response.status})`)

  const total = Number(response.headers.get('content-length'))
  const reader = response.body.getReader()
  const chunks = []
  let loaded = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    chunks.push(value)
    loaded += value.length
    if (total > 0) onProgress(Math.round((loaded / total) * 100))
  }
  return new Blob(chunks)
}

async function loadFile(url, onProgress = () => {}) {
  const cache = await caches.open(CACHE_NAME)
  let response = await cache.match(url)
  if (! response) {
    const blob = await download(url, onProgress)
    await cache.put(url, new Response(blob))
    response = new Response(blob)
  }
  const unzipped = response.body.pipeThrough(new DecompressionStream('gzip'))
  return new Uint8Array(await new Response(unzipped).arrayBuffer())
}

// -----

// Not cached: the engine replaces its buffer when its memory grows.
function memory() {
  return new Uint8Array(wasm.memory.buffer)
}

function withBytes(bytes, callback) {
  const pointer = wasm.tinyasr_alloc(bytes.length)
  memory().set(bytes, pointer)
  try {
    return callback(pointer, bytes.length)
  }
  finally {
    wasm.tinyasr_dealloc(pointer, bytes.length)
  }
}

function readString(pointer) {
  const bytes = memory()
  return new TextDecoder().decode(bytes.slice(pointer, bytes.indexOf(0, pointer)))
}

function createOrThrow(create) {
  return withBytes(new Uint8Array(ERROR_SIZE), (error, errorSize) => {
    const pointer = create(error, errorSize)
    if (pointer === 0) throw new Error(readString(error))
    return pointer
  })
}

function createModel(speech, vad) {
  return withBytes(speech, (speechPointer, speechSize) =>
    withBytes(vad, (vadPointer, vadSize) =>
      createOrThrow((error, errorSize) =>
        wasm.tinyasr_load(speechPointer, speechSize, vadPointer, vadSize, error, errorSize)
      )
    )
  )
}

function createSession(model, language) {
  return withBytes(new TextEncoder().encode(`${language}\0`), (languagePointer) =>
    createOrThrow((error, errorSize) =>
      wasm.tinyasr_session_new(model, languagePointer, wasm.tinyasr_clock(), GREEDY_BEAM, 0, error, errorSize)
    )
  )
}

// -----

async function open({ speechUrl, vadUrl, language }) {
  const [{ instance }, speech, vad] = await Promise.all([
    WebAssembly.instantiateStreaming(fetch(wasmUrl), { env: { now: () => performance.now() / 1000 } }),
    loadFile(speechUrl, (percent) => postMessage({ type: 'progress', percent })),
    loadFile(vadUrl),
  ])
  wasm = instance.exports
  session = createSession(createModel(speech, vad), language)
  postMessage({ type: 'open' })
}

function toText(words) {
  return words.map((word) => word.join ? word.text : ` ${word.text}`).join('').trim()
}

function publish(event) {
  if (event.type === 'commit') {
    lastPartial = ''
    postMessage({ type: 'final', text: toText(event.words) })
  }
  else if (event.type === 'partial') {
    const text = toText([...event.open, ...event.tail])
    if (text === lastPartial) return
    lastPartial = text
    postMessage({ type: 'partial', text })
  }
}

function recognize(audioData) {
  const samples = Float32Array.from(new Int16Array(audioData.buffer), (sample) => sample / 32768)
  const events = withBytes(new Uint8Array(samples.buffer), (pointer) =>
    readString(wasm.tinyasr_session_push(session, pointer, samples.length))
  )
  JSON.parse(events).forEach(publish)
}

onmessage = async ({ data }) => {
  try {
    if (data.type === 'open') await open(data)
    else if (data.type === 'audio') recognize(data.audioData)
  }
  catch (error) {
    postMessage({ type: 'error', error })
  }
}
