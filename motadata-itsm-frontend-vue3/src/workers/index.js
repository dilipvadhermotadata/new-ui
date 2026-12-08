import * as Comlink from 'comlink'

const hierarchyWorker = Comlink.wrap(
  new Worker(new URL('./hierarchy/comlink-wrapper.js', import.meta.url))
)

export { hierarchyWorker }
