import { shallowReactive } from 'vue'

// Name -> Lucide component. Anything absent falls through to Font Awesome,
// so an empty registry is byte-identical to the pre-Lucide behaviour.
// shallowReactive because src/assets/icons/index.js registers asynchronously,
// i.e. possibly after the first render.
export const lucideRegistry = shallowReactive({})

export const MLucideLibrary = {
  add: (icons) => Object.assign(lucideRegistry, icons),
}
