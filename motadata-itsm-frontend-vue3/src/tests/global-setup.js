// Polyfill crypto.hash for Node <21 (@vitejs/plugin-vue 6.x needs it)
import crypto from 'node:crypto'

export function setup() {
  if (!crypto.hash) {
    crypto.hash = (algo, data, encoding) =>
      crypto.createHash(algo).update(data).digest(encoding)
  }
}
