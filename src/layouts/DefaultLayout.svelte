<div class="wrapper">
  <header>
    <h2>Spiich</h2>
  </header>
  <main>
    <slot/>
  </main>
  <footer class="footer">
    <p>English Speech to Text using Assembly AI + Google Translation</p>
  </footer>
</div>


<style lang="sass">
.wrapper
  display: grid
  grid-template-rows: 50px auto 35px
  min-height: 100vh

  header
    display: flex
    align-items: center
    justify-content: center
    border-bottom: solid 2px var(--main-color)

  footer
    display: flex
    align-items: center
    justify-content: center
    color: var(--footer-color)
    background: var(--footer-bg)
</style>
