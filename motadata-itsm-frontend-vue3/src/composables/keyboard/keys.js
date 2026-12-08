// Parsing, matching and display formatting for shortcut combos.
// A combo string is modifiers + one key, e.g. 'ctrl+shift+f', 'alt+]', '+'.

const ALIASES = {
  esc: 'escape',
  up: 'arrowup',
  down: 'arrowdown',
  left: 'arrowleft',
  right: 'arrowright',
  plus: '+',
  minus: '-',
}

// Keys whose event.key differs when Shift is physically involved — accept the
// shifted twin so '+' works on layouts where it is Shift+'='.
const TWINS = {
  '+': ['+', '='],
  '-': ['-', '_'],
  '?': ['?', '/'],
}

export function parseCombo(combo) {
  // A literal '+' key vanishes when splitting on '+' — rewrite it to its alias
  // first ('+' → 'plus', 'ctrl++' → 'ctrl+plus').
  const normalised = String(combo).toLowerCase().replace(/\+$/, 'plus')
  const parts = normalised.split('+').filter(Boolean)
  const mods = { ctrl: false, shift: false, alt: false, meta: false }
  let key = null
  for (const raw of parts) {
    if (raw in mods) mods[raw] = true
    else key = ALIASES[raw] || raw
  }
  return { ...mods, key }
}

export function eventMatches(parsed, event) {
  if (!parsed.key) return false
  // ctrl accepts meta so mac users get ⌘ for free; the others are exact
  const ctrlLike = event.ctrlKey || event.metaKey
  if (parsed.ctrl !== ctrlLike) return false
  if (parsed.alt !== event.altKey) return false
  if (parsed.meta && !event.metaKey) return false
  const key = (event.key || '').toLowerCase()
  const accepted = TWINS[parsed.key] || [parsed.key]
  if (!accepted.includes(key)) return false
  // shift must match exactly unless the key itself needs it (?, +, _)
  if (!TWINS[parsed.key] && parsed.shift !== event.shiftKey) return false
  return true
}

const DISPLAY = {
  escape: 'Escape',
  arrowup: '↑',
  arrowdown: '↓',
  arrowleft: '←',
  arrowright: '→',
}

/** 'ctrl+shift+f' → ['Ctrl', 'Shift', 'F'] for <kbd> chips. */
export function formatCombo(combo) {
  const p = parseCombo(combo)
  const chips = []
  if (p.ctrl) chips.push('Ctrl')
  if (p.alt) chips.push('Alt')
  if (p.shift) chips.push('Shift')
  if (p.key) chips.push(DISPLAY[p.key] || (p.key.length === 1 ? p.key.toUpperCase() : p.key))
  return chips
}
