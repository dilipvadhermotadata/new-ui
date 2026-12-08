// Static font registry for the Font Family preference (Improvement 46673).
// Values are font KEYS, never CSS stacks — the backend persists the key
// opaquely and this map is the single key -> stack translation point.
// One global font (not per language): a stack can name several scripts and
// the browser picks per character, so a language->font map buys nothing.
export const DEFAULT_FONT_FAMILY = 'inter'

export const FONT_FAMILY_MAP = {
  arial: { text: 'Arial', stack: 'Arial, Arimo, Helvetica, sans-serif' },
  arvo: { text: 'Arvo', stack: 'Arvo, sans-serif' },
  calibri: { text: 'Calibri', stack: 'Calibri, Carlito, Candara, sans-serif' },
  cairo: { text: 'Cairo', stack: 'Cairo, sans-serif' },
  'droid-sans': { text: 'Droid Sans', stack: "'Droid Sans', 'Noto Sans', sans-serif" },
  'fira-sans': { text: 'Fira Sans', stack: "'Fira Sans', sans-serif" },
  helvetica: { text: 'Helvetica', stack: 'Helvetica, Arimo, Arial, sans-serif' },
  'ibm-plex-sans': { text: 'IBM Plex Sans', stack: "'IBM Plex Sans', sans-serif" },
  inter: { text: 'Inter', stack: "'Inter', sans-serif" },
  lato: { text: 'Lato', stack: 'Lato, sans-serif' },
  'noto-sans': { text: 'Noto Sans', stack: "'Noto Sans', sans-serif" },
  'nunito-sans': { text: 'Nunito Sans', stack: "'Nunito Sans', sans-serif" },
  'open-sans': { text: 'Open Sans', stack: "'Open Sans', sans-serif" },
  oswald: { text: 'Oswald', stack: 'Oswald, sans-serif' },
  'pt-sans': { text: 'PT Sans', stack: "'PT Sans', sans-serif" },
  roboto: { text: 'Roboto', stack: 'Roboto, sans-serif' },
  'source-sans-pro': { text: 'Source Sans Pro', stack: "'Source Sans Pro', sans-serif" },
  'trebuchet-ms': { text: 'Trebuchet MS', stack: "'Trebuchet MS', 'Fira Sans', sans-serif" },
  verdana: { text: 'Verdana', stack: "Verdana, Geneva, 'Open Sans', sans-serif" },
}

export function getFontFamilyOptions() {
  return Object.entries(FONT_FAMILY_MAP).map(([key, { text, stack }]) => ({
    key,
    text,
    stack,
  }))
}

// Unknown / empty / undefined keys fall back to the zero-config default — never throws.
export function getFontFamilyStack(key) {
  const entry = key && FONT_FAMILY_MAP[key]
  return (entry && entry.stack) || FONT_FAMILY_MAP[DEFAULT_FONT_FAMILY].stack
}

export function applyFontFamily(key) {
  document.documentElement.style.setProperty('--app-font-family', getFontFamilyStack(key))
}
