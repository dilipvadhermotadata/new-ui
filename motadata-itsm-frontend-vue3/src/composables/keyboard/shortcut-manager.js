import { parseCombo, eventMatches } from './keys.js'

const scopes = new Map() // name -> { priority, active, bindings }
let enabled = true
let listening = false
// Recomputed only when scopes change, not on every keystroke.
let orderedScopes = null
let swallowNextAltKeyup = false

function handleKeyup(event) {
  if (event.key !== 'Alt') return
  if (!swallowNextAltKeyup) return
  swallowNextAltKeyup = false
  event.preventDefault()
}

// Product rule: shortcuts are off while the user is typing in a field.
const TYPING_SELECTOR =
  'input, textarea, select, [contenteditable]:not([contenteditable="false"]), .ProseMirror, .aie-container'

const isTypingTarget = (el) => Boolean(el?.closest?.(TYPING_SELECTOR))

function handleKeydown(event) {
  if (!enabled || event.isComposing) return
  // A pending swallow is stale here (its keyup was lost to a focus change);
  // without this the user's next deliberate Alt-menu open would be eaten.
  if (event.key === 'Alt') swallowNextAltKeyup = false
  if (!orderedScopes) {
    orderedScopes = [...scopes.values()].sort((a, b) => b.priority - a.priority)
  }
  const typing = isTypingTarget(event.target)

  for (const scope of orderedScopes) {
    if (!scope.active) continue
    for (const b of scope.bindings) {
      if (typing && !b.allowInInput) continue
      if (event.repeat && !b.repeat) continue
      // A key must not act when the feature it drives is absent from the page.
      if (b.available && !b.available()) continue
      if (!eventMatches(b.parsed, event)) continue
      if (b.preventDefault !== false) {
        event.preventDefault()
        // Chrome/Firefox open their own menu on the Alt keyup even though the
        // keydown was prevented — swallow it so the menu does not flash open.
        if (b.parsed?.alt) swallowNextAltKeyup = true
      }
      if (b.stopPropagation !== false) event.stopPropagation()
      b.handler(event)
      return
    }
  }
}

const syncListener = () => {
  const wanted = scopes.size > 0
  if (wanted && !listening) {
    window.addEventListener('keydown', handleKeydown, true)
    window.addEventListener('keyup', handleKeyup, true)
    listening = true
  } else if (!wanted && listening) {
    window.removeEventListener('keydown', handleKeydown, true)
    window.removeEventListener('keyup', handleKeyup, true)
    listening = false
  }
}

export const shortcutManager = {
  register(name, { priority = 10, bindings = [], active = true } = {}) {
    const seen = new Set()
    const prepared = bindings.map((b) => {
      if (import.meta.env?.DEV && seen.has(b.keys)) {
        console.warn(`[shortcuts] duplicate combo "${b.keys}" in scope "${name}"`)
      }
      seen.add(b.keys)
      return { ...b, parsed: parseCombo(b.keys) }
    })
    scopes.set(name, { priority, active, bindings: prepared })
    orderedScopes = null
    syncListener()
  },
  unregister(name) {
    scopes.delete(name)
    orderedScopes = null
    syncListener()
  },
  setActive(name, value) {
    const s = scopes.get(name)
    if (s) s.active = Boolean(value)
  },
  /** Names of currently active scopes, highest priority first. */
  activeScopes: () =>
    [...scopes.entries()]
      .filter(([, s]) => s.active)
      .sort((a, b) => b[1].priority - a[1].priority)
      .map(([name]) => name),
  setEnabled(value) {
    enabled = Boolean(value)
  },
  /** Bindings of a scope, for help UIs — unavailable ones are omitted so the
      help never advertises a key that cannot act here. */
  list: (name) =>
    (scopes.get(name)?.bindings || [])
      .filter((b) => !b.available || b.available())
      .map(({ parsed, handler, available, ...b }) => b),
}
