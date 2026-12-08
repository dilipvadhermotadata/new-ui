let TinyColorFn

import(/* webpackChunkName: "utils" */ '@thebespokepixel/es-tinycolor').then((c) => {
  TinyColorFn = c.tinycolor
})

/**
 * Highcharts writes colours straight onto SVG presentation attributes, where
 * `var(--x)` is invalid and silently drops the mark — resolve tokens first.
 */
export function resolveCssVar(value) {
  if (typeof value !== 'string') return value
  const match = value.match(/^\s*var\(\s*(--[^,)\s]+)\s*(?:,\s*([^)]+))?\)\s*$/)
  if (!match) return value
  // The theme lives on `body[data-theme]`, so :root alone always reads as light.
  const scope = typeof window === 'undefined' ? null : document?.body || document?.documentElement
  if (!scope) return match[2]?.trim() || value
  const resolved = getComputedStyle(scope).getPropertyValue(match[1]).trim()
  return resolved || match[2]?.trim() || value
}

export function getTagStyleFromColor(mainColor, theme) {
  if (TinyColorFn && mainColor) {
    const resolvedColor = resolveCssVar(mainColor)
    const c = TinyColorFn(resolvedColor)
    const luminance = c.getLuminance()
    if (theme === 'dark_theme' && luminance >= 0 && luminance <= 0.2) {
      return {
        backgroundColor: 'rgba(255, 255, 255, 0.65)',
        color: mainColor,
        borderColor: 'transparent',
      }
    } else if (theme === 'light_theme' && luminance <= 1 && luminance >= 0.65) {
      return {
        backgroundColor: 'rgba(0, 0, 0, 0.35)',
        color: mainColor,
        borderColor: 'transparent',
      }
    }
    return {
      backgroundColor: c.setAlpha(0.2).toRgbString(),
      color: mainColor,
      borderColor: 'transparent',
    }
  }
  return {
    backgroundColor: 'var(--dropdown-trigger-icon-bg)',
    color: 'var(--white-regular)',
  }
}

export const colors = {
  primary: 'var(--chart-vivid-teal)',
  success: 'var(--secondary-green)',
  'success-partial': 'var(--chart-lime-green)',
  error: 'var(--secondary-red)',
  warning: 'var(--secondary-orange)',
  orange: 'var(--secondary-orange)',
  golden: 'var(--secondary-yellow)',
  'neutral-light': 'var(--neutral-light)',
  'neutral-lighter': 'var(--neutral-lighter)',
  'neutral-lightest': 'var(--neutral-lightest)',
  'neutral-regular': 'var(--neutral-regular)',
  default: '#ffffff',
  'warning-light': 'var(--secondary-yellow)',
  yellow: 'var(--secondary-yellow)',
  brown: 'var(--brown-bg)',
  red: 'var(--secondary-red)',
  'primary-alt': 'var(--primary-alt)',
  purple: 'var(--chart-neon-purple)',
}

export const getRandomColor = () => {
  var o = Math.round
  var r = Math.random
  var s = 255
  return `rgba(${o(r() * s)}, ${o(r() * s)}, ${o(r() * s)}, 0.6)`
}

export function hexToRgbA(hex, alpha) {
  let c
  if (/^#([A-Fa-f0-9]{3}){1,2}$/.test(hex)) {
    c = hex.substring(1).split('')
    if (c.length === 3) {
      c = [c[0], c[0], c[1], c[1], c[2], c[2]]
    }
    c = `0x${c.join('')}`
    return `rgba(${[(c >> 16) & 255, (c >> 8) & 255, c & 255].join(',')}, ${alpha})`
  }
  throw new Error('Bad Hex')
}

// Parse a color string (hex or rgb/rgba) to [r, g, b] (0-255), or null if unparseable.
function parseRgb(color) {
  const resolved = resolveCssVar(color)
  if (typeof resolved !== 'string') return null
  const hexMatch = resolved.trim().match(/^#?([a-f\d]{3}|[a-f\d]{6})$/i)
  if (hexMatch) {
    let h = hexMatch[1]
    if (h.length === 3) {
      h = h
        .split('')
        .map((x) => x + x)
        .join('')
    }
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]
  }
  const rgbMatch = resolved.match(/(\d+)[,\s]+(\d+)[,\s]+(\d+)/)
  if (rgbMatch) return [+rgbMatch[1], +rgbMatch[2], +rgbMatch[3]]
  return null
}

// WCAG relative luminance (0-1) for an [r, g, b] triple.
function relativeLuminance([r, g, b]) {
  const channel = (c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

// Returns a readable text color for content placed ON TOP of `color`.
// Defaults to lightText and only switches to darkText when the background is light
// enough that light text would be illegible. This keeps saturated brand primaries
// (blue, green, red, orange, purple) showing light text, while still flipping to
// dark text on genuinely light / pastel palettes.
export function getContrastColor(color, lightText = '#ffffff', darkText = '#1d2a3e') {
  const bg = parseRgb(color)
  if (!bg) return lightText
  // Relative luminance ranges 0 (black) → 1 (white). 0.55 keeps mid-tone brand
  // colors on light text and only uses dark text for clearly light backgrounds.
  return relativeLuminance(bg) > 0.55 ? darkText : lightText
}

// WCAG contrast ratio between two colors. Returns 1 (identical luminance) up to
// 21 (black on white). Used to decide if two colors are visually distinguishable
// e.g. a brand link color vs. the body text it sits next to. Unparseable input
// returns 1 ("treat as too similar") so callers fall back to a safe default.
export function getContrastRatio(colorA, colorB) {
  const a = parseRgb(colorA)
  const b = parseRgb(colorB)
  if (!a || !b) return 1
  const lA = relativeLuminance(a)
  const lB = relativeLuminance(b)
  const [hi, lo] = lA > lB ? [lA, lB] : [lB, lA]
  return (hi + 0.05) / (lo + 0.05)
}

export function getColorFadeValue(mainColor, alpha) {
  if (TinyColorFn && mainColor) {
    // Resolve `var(--x)` first — TinyColor can't parse CSS vars and silently
    // falls back to black, which turned tinted pills (e.g. the green/red edge
    // labels) into a grey wash. No-op for plain hex/rgb inputs.
    const color = TinyColorFn(resolveCssVar(mainColor))
    return color.setAlpha(alpha)
  } else {
    return mainColor
  }
}

// what an unset colour (`''`) renders as, shared by FlotoColorSelect and its consumers
export const DEFAULT_COLOR = {
  token: '--neutral-lightest',
  bg: 'var(--neutral-lightest)',
  ink: 'var(--page-text-color)',
}
