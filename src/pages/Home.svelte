<script>
import { onMount } from 'svelte'
import Microphone from '../lib/microphone'
import Translator from '../lib/translator'
import AssemblyAIWebSocket from '../lib/assembly_ai_websocket'
import ElevenLabsWebSocket from '../lib/elevenlabs_websocket'
import TinyASR from '../lib/tinyasr'
import Config from '../../config'

let provider = 'assemblyai'
let isRecording = false
let speechModelStatus = ''
let microphone = null
let translator = null
let translatorProgress = 0
let translatorStatus = 'checking'   // checking | missing | loading | ready | error
let language = Translator.languages()[0].code
let ws = null

let conversations = []
let current = ''
let currentTranslation = ''

let dom = {
  box: null,
}

// -----

async function getToken() {
  let response = await fetch(`http://localhost:${Config.port}/token/${provider}`, {
    method: 'GET',
  })
  const data = await response.json()
  return data.token
}

function autoScroll() {
  setTimeout(() => { dom.box.scrollTop = dom.box.scrollHeight }, 50)
}

function onChangeLanguage(e) {
  language = e.target.value
  loadTranslator()
}

async function loadTranslator() {
  const target = language
  translatorStatus = 'loading'
  translatorProgress = 0
  try {
    const loaded = await translator.create('en', target)
    if (! loaded) return
    translatorStatus = 'ready'
  }
  catch (err) {
    if (target !== language) return
    console.error('Cannot load the translator:', err)
    translatorStatus = 'error'
    return
  }
  await checkUntranslated()
}

async function initTranslator() {
  let availability = 'downloadable'
  try {
    availability = await Translator.availability('en', language)
  }
  catch (err) {
    console.error('Cannot check the translator availability:', err)
  }
  if (translatorStatus !== 'checking') return
  if (availability === 'available') {
    await loadTranslator()
  }
  else {
    translatorStatus = 'missing'
  }
}

async function checkUntranslated() {
  for (let i = 0; i < conversations.length; i++) {
    let conv = conversations[i]
    if (conv.tr === null && translator?.isReady()) {
      let tr = await translator.translate(conv.content)
      conv.tr = {lg: translator.targetLanguage(), content: tr}
    }
  }
  conversations = conversations
}

onMount(() => {
  if (Translator.isAvailable()) {
    translator = new Translator()
    translator.onProgress = (percent) => {
      translatorProgress = percent
    }
    initTranslator()
  }
})

// -----

function onWsOpen(_event) {
  speechModelStatus = ''
  if (microphone) {
    microphone.startRecording()
  }
}

function onWsMessage(data) {
  if (data.type === 'final') {
    if (translator?.isReady()) {
      translator.translate(data.text, (text) => {
        conversations = [...conversations, {lg: "en", content: data.text, tr: {lg: translator.targetLanguage(), content: text}}]
      })
    }
    else {
      conversations = [...conversations, {lg: "en", content: data.text, tr: null}]
    }
    current = ''
    currentTranslation = ''
  }
  else if (data.type === 'partial') {
    if (translator?.isReady()) {
      translator.translate(data.text, (text) => { currentTranslation = text })
    }
    else {
      currentTranslation = '-- Waiting translator --'
    }
    current = data.text
  }
  autoScroll()
}

// -----

function connectTinyASR() {
  speechModelStatus = 'Loading speech model...'
  ws = new TinyASR()
  ws.onOpen = onWsOpen
  ws.onMessage = onWsMessage
  ws.onProgress = (percent) => {
    speechModelStatus = percent < 100 ? `Downloading speech model ${percent}%` : 'Loading speech model...'
  }
  ws.onError = (error) => {
    if (isRecording) onToggleRecord()
    alert(`TinyASR failed: ${error?.message ?? error}`)
  }
  ws.connect()
}

async function connectWebSocket() {
  const token = await getToken()
  if (token === null) {
    alert(`Cannot get ${Config.providers[provider].label} websocket token`)
    throw `Cannot get ${Config.providers[provider].label} websocket token`
  }

  ws = provider === 'assemblyai'
    ? new AssemblyAIWebSocket()
    : new ElevenLabsWebSocket()

  ws.onOpen = onWsOpen
  ws.onMessage = onWsMessage
  ws.connect(token)
}

async function onToggleRecord() {
  if (isRecording) {
    speechModelStatus = ''
    if (ws) {
      ws.close()
      if (current !== '') {
        if (! translator?.isReady()) {
          conversations = [...conversations, {lg: 'en', content: current, tr: null}]
        }
        else {
          conversations = [...conversations, {lg: 'en', content: current, tr: {lg: translator.targetLanguage(), content: currentTranslation}}]
        }
      }
      current = ''
      currentTranslation = ''
    }
    autoScroll()
    if (microphone) {
      microphone.stopRecording()
    }
  }
  else {
    if (translator !== null && ['checking', 'missing', 'error'].includes(translatorStatus)) {
      loadTranslator()
    }

    microphone = new Microphone()
    await microphone.permission()

    if (provider === 'tinyasr') connectTinyASR()
    else await connectWebSocket()

    microphone.onAudio = (audioChunk) => {
      if (ws.isOpen()) ws.send(audioChunk)
    }
  }

  isRecording = !isRecording
}
</script>


<div class="sub-header">
  <div>
    <select bind:value={provider} disabled={isRecording}>
      {#each Object.entries(Config.providers) as [key, p]}
        <option value={key}>{p.label}</option>
      {/each}
    </select>
    <button class:stop={isRecording} type="button" on:click={onToggleRecord}>
      {#if isRecording}
        Stop Recording
      {:else}
        Start Recording
      {/if}
    </button>
    {#if speechModelStatus !== ''}
      <span class="downloading">{speechModelStatus}</span>
    {/if}
  </div>
  <div>
    {#if translator !== null}
      {#if translatorStatus === 'loading'}
        <span class="downloading">
          {#if translatorProgress > 0 && translatorProgress < 100}
            Downloading model {translatorProgress}%
          {:else}
            Loading model...
          {/if}
        </span>
      {:else if translatorStatus === 'missing'}
        <button class="download" type="button" on:click={loadTranslator}>Download translation model</button>
      {:else if translatorStatus === 'error'}
        <button class="download" type="button" on:click={loadTranslator}>Translation failed, retry</button>
      {/if}
      <select on:change={onChangeLanguage}>
        {#each Translator.languages() as language}
          <option value="{language.code}">{language.name}</option>
        {/each}
      </select>
    {:else}
      <p>Translation not available (Need Google Chrome)</p>
    {/if}
  </div>
</div>

<div class="box">
  <div class="scroller" bind:this={dom.box}>
    {#each conversations as conv}
      <div class="row">
        <div class="bubble">
          <p class="lg">{conv.lg}</p>
          <p>{conv.content}</p>
        </div>
        <div class="bubble">
          {#if conv.tr === null}
            <p class="missing">(missing translation)</p>
          {:else}
            <p class="lg">{conv.tr.lg}</p>
            <p>{conv.tr.content}</p>
          {/if}
        </div>
      </div>
    {/each}

    {#if current.length != 0}
      <div class="row">
        <div class="bubble">
          <p>{current}</p>
        </div>
        <div class="bubble">
          {#if translator === null}
            <p class="missing">(Translation not available)</p>
          {:else}
            <p>{currentTranslation}</p>
          {/if}
        </div>
      </div>
    {/if}
  </div>
</div>


<style lang="sass">
.sub-header
  display: grid
  grid-template-columns: 1fr 1fr
  height: 50px
  padding: 0 1.1em

  div
    display: flex
    align-items: center

  div:nth-child(1)
    gap: 0.7em

  div:nth-child(2)
    justify-content: right

.box
  background: var(--surface-1)
  border-radius: var(--border-radius)
  height: calc(100vh - 50px - 50px - 35px - 15px)
  margin: 0 0.6em

.scroller
  height: 100%
  overflow: scroll

.row
  display: grid
  grid-template-columns: 1fr 1fr
  gap: 0.8em
  padding: 0 0.7em

.bubble
  color: var(--second-color)
  background: var(--surface-2)
  border-radius: var(--border-radius)
  padding: 0.6em
  margin-top: 0.6em

  p.missing
    text-align: right
    font-style: italic

  p.lg
    color: var(--main-color)
    text-transform: uppercase
    text-align: right
    margin-bottom: 5px

.downloading
  display: block
  color: white
  margin-right: 1.1em

button
  color: white
  padding: 0.4em 0.7em
  border-radius: var(--border-radius)
  cursor: pointer
  background: #10b981
  font-size: 0.9em
  font-weight: 600
  border: none
  transition: background 0.2s ease

button.download
  margin-right: 1.1em

button:hover
  background: #059669

button.stop
  color: white
  background: red

button.stop:hover
    background: #d61c1c

select
  color: white
  background-color: #2d70df
  font-size: 0.9em
  cursor: pointer
  padding: 0.4em 0.7em
  border: none
  border-radius: var(--border-radius)
</style>
