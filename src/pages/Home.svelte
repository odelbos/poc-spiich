<script>
let conversations = [
  {
    lg: 'en',
    content: 'Hello world',
    tr: {
      lg: 'fr',
      content: 'Bonjour le monde',
    },
  },
  {
    lg: 'en',
    content: 'Hello world',
    tr: null,
  },
  {
    lg: 'en',
    content: 'first sentence',
    tr: {
      lg: 'fr',
      content: 'première phrase',
    },
  },
]
</script>


<div class="sub-header">
  <div>Left</div>
  <div>Right</div>
</div>

<div class="box">
  <div class="scroller">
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
</style>
