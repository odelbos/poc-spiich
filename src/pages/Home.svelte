<script>
import { onMount } from 'svelte'
import Microphone from '../lib/microphone'
import Translator from '../lib/translator'
import AssemblyAIWebSocket from '../lib/assembly_ai_websocket'
import Config from '../../config'

let isRecording = false
let microphone = null
let translator = null
let translatorProgress = 100
let ws = null

let conversations = []
let current = ''
let currentTranslation = ''

let dom = {
  box: null,
}

// -----

async function getToken() {
  let response = await fetch(`http://localhost:${Config.port}/token`, {
    method: 'GET',
  })
  const data = await response.json()
  return data.token
}

function autoScroll() {
  setTimeout(() => { dom.box.scrollTop = dom.box.scrollHeight }, 50)
}

async function onChangeLanguage(e) {
  translator.create('en', e.target.value)
}

async function checkUntranslated() {
  let tmp = []
  for (let i = 0; i < conversations.length; i++) {
    let conv = conversations[i]
    if (conv.tr === null && translator?.isReady()) {
      let tr = await translator.translate(conv.content)
      conv.tr = {lg: translator.targetLanguage(), content: tr}
    }
    tmp.push(conv)
  }
  conversations = tmp
}

onMount(() => {
  if (Translator.isAvailable()) {
    translator = new Translator()
    translator.onProgress = (percent) => {
      translatorProgress = percent
      if (percent == 100) {
        setTimeout(() => { checkUntranslated() }, 100)
      }
    }
    translator.create('en', 'fr')
  }
})

// -----

ws = new AssemblyAIWebSocket()

ws.onOpen = (_event) => {
  if (microphone) {
    microphone.startRecording()
  }
}

ws.onMessage = (data) => {
  if (data.type === 'Turn') {
    if (data.end_of_turn === true) {
      if (translator?.isReady()) {
        translator.translate(data.transcript, (text) => {
          conversations = [...conversations, {lg: "en", content: data.transcript, tr: {lg: translator.targetLanguage(), content: text}}]
        })
      }
      else {
          conversations = [...conversations, {lg: "en", content: data.transcript, tr: null}]
      }
      current = ''
      currentTranslation = ''
    }
    else {
      if (translator?.isReady()) {
        translator.translate(data.transcript, (text) => { currentTranslation = text })
      }
      else {
          currentTranslation = '-- Waiting translator --'
      }
      current = data.transcript
    }
    autoScroll()
  }
}

// -----

async function onToggleRecord() {
  if (isRecording) {
    if (ws) {
      ws.send(JSON.stringify({type: 'Terminate'}))
      ws.close()
      if (current !== '') {
        if (translator === null) {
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
    microphone = new Microphone()
    await microphone.permission()
    //
    // TODO: Handle the case when permission was not allowed
    //

    const token = await getToken()
    if (token === null) {
      alert('Cannot get Assembly AI websocket token')
      throw 'Cannot get Assembly AI websocket token'
    }

    ws.connect(token)

    microphone.onAudio = (audioChunk) => {
      if (ws.isOpen()) ws.send(audioChunk)
    }
  }

  isRecording = ! isRecording
}
</script>


<div class="sub-header">
  <div>
    <button class:stop={isRecording} type="button" on:click={onToggleRecord}>
      {#if isRecording}
        Stop Recording
      {:else}
        Start Recording
      {/if}
    </button>
  </div>
  <div>
    {#if translator !== null}
      {#if translatorProgress < 100}
        <span class="downloading">Downloading model {translatorProgress}%</span>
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
