/**
 * Helpers for the Foundations pages. Every value shown on those pages is read
 * LIVE from the running stylesheet (getComputedStyle), so the docs can never
 * drift from src/design/variable.less — and they follow the Theme toolbar.
 */
import { ref, onMounted, onBeforeUnmount } from 'vue'

/** Raw computed value of a custom property (var() references already substituted). */
export function readVar(name, el = document.body) {
  return getComputedStyle(el).getPropertyValue(name).trim()
}

let probe
/** Resolve any CSS colour (incl. color-mix) to the browser's computed rgb()/color() string. */
export function resolveColor(value) {
  if (!value) return null
  if (!probe) {
    probe = document.createElement('span')
    probe.style.display = 'none'
    document.body.appendChild(probe)
  }
  probe.style.color = ''
  probe.style.color = value
  if (!probe.style.color) return null
  return getComputedStyle(probe).color
}

const hex2 = (n) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, '0')

/** Parse a computed colour string to { r, g, b, a } (0–255, alpha 0–1). */
export function parseColor(str) {
  if (!str) return null
  let m = str.match(/rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)/)
  if (m) {
    const a = m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4])
    return { r: +m[1], g: +m[2], b: +m[3], a }
  }
  m = str.match(/color\(srgb\s+([\d.e-]+)\s+([\d.e-]+)\s+([\d.e-]+)(?:\s*\/\s*([\d.e-]+%?))?\s*\)/)
  if (m) {
    const a = m[4] === undefined ? 1 : m[4].endsWith('%') ? parseFloat(m[4]) / 100 : parseFloat(m[4])
    return { r: +m[1] * 255, g: +m[2] * 255, b: +m[3] * 255, a }
  }
  return null
}

/** '#07101f', or '#07101f · 12%' for translucent colours. */
export function toHex(str) {
  const c = parseColor(str)
  if (!c) return str || ''
  const hex = `#${hex2(c.r)}${hex2(c.g)}${hex2(c.b)}`
  return c.a < 1 ? `${hex} · ${Math.round(c.a * 100)}%` : hex
}

/** Relative luminance (WCAG) — used to pick legible text on a swatch. */
export function luminance(str) {
  const c = parseColor(str)
  if (!c) return 1
  const lin = (v) => {
    v /= 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }
  // Translucent colours are shown over the page background; approximate with white/dark mix.
  return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b)
}

export function contrastRatio(a, b) {
  const la = luminance(a)
  const lb = luminance(b)
  const [hi, lo] = la > lb ? [la, lb] : [lb, la]
  return (hi + 0.05) / (lo + 0.05)
}

/** Describe a token: raw value, resolved colour, hex. */
export function describeToken(name) {
  const raw = readVar(name)
  const isGradient = /gradient\(/.test(raw)
  const resolved = isGradient ? null : resolveColor(raw)
  return {
    name,
    raw,
    isGradient,
    isColor: !!resolved,
    resolved,
    hex: resolved ? toHex(resolved) : '',
    missing: !raw,
  }
}

/**
 * Reactive "tick" that bumps whenever the Theme or Direction toolbar changes
 * (body[data-theme], body.class, html[dir]). Read `tick.value` inside a
 * computed to recompute live values.
 */
export function useThemeTick() {
  const tick = ref(0)
  const theme = ref(document.body.getAttribute('data-theme') || 'light-theme')
  let obs
  onMounted(() => {
    obs = new MutationObserver(() => {
      theme.value = document.body.getAttribute('data-theme') || 'light-theme'
      tick.value++
    })
    obs.observe(document.body, { attributes: true, attributeFilter: ['data-theme', 'class'] })
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['dir'] })
    // Fonts / late stylesheets: one extra pass after paint.
    requestAnimationFrame(() => tick.value++)
  })
  onBeforeUnmount(() => obs && obs.disconnect())
  return { tick, theme }
}

/**
 * Every custom property declared on `:root` or `[data-theme='dark-theme']` in
 * the loaded stylesheets, with the scope(s) that declare it.
 */
export function collectDeclaredTokens() {
  const found = new Map()
  const visit = (rules) => {
    for (const rule of rules) {
      if (rule.cssRules && !rule.selectorText) {
        visit(rule.cssRules)
        continue
      }
      const sel = rule.selectorText
      if (!sel || !rule.style) continue
      const scope = /dark-theme/.test(sel) ? 'dark' : /^(:root|html)(\s*,|$)/.test(sel.trim()) ? 'root' : null
      if (!scope) continue
      for (let i = 0; i < rule.style.length; i++) {
        const prop = rule.style[i]
        if (!prop.startsWith('--')) continue
        const entry = found.get(prop) || { name: prop, scopes: new Set() }
        entry.scopes.add(scope)
        found.set(prop, entry)
      }
    }
  }
  for (const sheet of document.styleSheets) {
    try {
      visit(sheet.cssRules)
    } catch {
      /* cross-origin sheet */
    }
  }
  return [...found.values()]
    .filter((t) => !t.name.startsWith('--tw-') && !t.name.startsWith('--ant'))
    .sort((a, b) => a.name.localeCompare(b.name))
}

/** Copy text; falls back to execCommand when the Clipboard API is blocked in the iframe. */
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    let ok = false
    try {
      ok = document.execCommand('copy')
    } catch {
      ok = false
    }
    ta.remove()
    return ok
  }
}
