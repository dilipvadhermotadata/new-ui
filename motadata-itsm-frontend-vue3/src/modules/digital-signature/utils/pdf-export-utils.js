/**
 * Style fixes applied to DOM elements before html2canvas capture,
 * so oklch/var() and computed styles are inlined and restored after capture.
 */

const COLOR_PROPS = [
  'color',
  'backgroundColor',
  'borderColor',
  'borderTopColor',
  'borderRightColor',
  'borderBottomColor',
  'borderLeftColor',
  'outlineColor',
]

const COLOR_FALLBACKS = {
  color: '#334155',
  backgroundColor: 'transparent',
  borderColor: '#e2e8f0',
  borderTopColor: '#e2e8f0',
  borderRightColor: '#e2e8f0',
  borderBottomColor: '#e2e8f0',
  borderLeftColor: '#e2e8f0',
  outlineColor: 'transparent',
}

const FONT_PROPS = [
  'fontFamily',
  'fontSize',
  'fontWeight',
  'fontStyle',
  'lineHeight',
  'letterSpacing',
  'textDecoration',
]

const LAYOUT_PROPS = [
  'padding',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'margin',
  'marginTop',
  'marginRight',
  'marginBottom',
  'marginLeft',
  'borderWidth',
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'borderStyle',
  'borderTopStyle',
  'borderRightStyle',
  'borderBottomStyle',
  'borderLeftStyle',
  'boxSizing',
  'minHeight',
  'minWidth',
  'display',
  'verticalAlign',
]

function toCssProp(jsProp) {
  return jsProp
    .replace(/([A-Z])/g, '-$1')
    .toLowerCase()
    .replace(/^-/, '')
}

function applyStyleFix(el, props, getValue) {
  const applied = []
  const list = [el, ...(el.querySelectorAll?.('*') ?? [])]
  list.forEach((node) => {
    if (!node.style) return
    const computed = window.getComputedStyle(node)
    props.forEach((prop) => {
      const cssProp = toCssProp(prop)
      const v = computed.getPropertyValue(cssProp) || computed[prop]
      if (v == null || v === '') return
      applied.push({ node, prop, prev: node.style[prop] })
      node.style[prop] = getValue(v, prop)
    })
  })
  return applied
}

function restoreStyleFix(applied) {
  applied.forEach(({ node, prop, prev }) => {
    if (node.style) node.style[prop] = prev ?? ''
  })
}

/** Inline oklch/var() and rgb/hex so html2canvas can parse; restore after capture. */
export function applyOklchFix(el) {
  const applied = []
  const list = [el, ...(el.querySelectorAll?.('*') ?? [])]
  list.forEach((node) => {
    if (!node.style) return
    const c = window.getComputedStyle(node)
    COLOR_PROPS.forEach((prop) => {
      const cssProp = toCssProp(prop)
      const v = c.getPropertyValue(cssProp) || c[prop]
      const s = String(v ?? '').trim()
      if (!s) return
      if (s.startsWith('rgb') || s.startsWith('#')) {
        applied.push({ node, prop, prev: node.style[prop] })
        node.style[prop] = v
      } else if (s.includes('oklch') || s.includes('var(')) {
        applied.push({ node, prop, prev: node.style[prop] })
        node.style[prop] = COLOR_FALLBACKS[prop] ?? 'transparent'
      }
    })
  })
  return applied
}

export function restoreOklchFix(applied) {
  restoreStyleFix(applied)
}

/** Inline font/text styles so html2canvas preserves bold, font family, etc. */
export function applyFontFix(el) {
  return applyStyleFix(el, FONT_PROPS, (v) => v)
}

export function restoreFontFix(applied) {
  restoreStyleFix(applied)
}

/** Inline padding, margin, border and layout for html2canvas. */
export function applyLayoutFix(el) {
  return applyStyleFix(el, LAYOUT_PROPS, (v) => v)
}

export function restoreLayoutFix(applied) {
  restoreStyleFix(applied)
}
