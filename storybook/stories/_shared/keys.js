/**
 * Key presses the way a real browser sends them.
 *
 * userEvent (storybook/test) creates keyboard events without the legacy
 * `keyCode` / `which`. Ant Design Vue's Input checks `e.keyCode === 13` for
 * `pressEnter`, so `userEvent.keyboard('{Enter}')` never reaches product
 * handlers wired to @pressEnter. These helpers dispatch keydown / keypress /
 * keyup with both the modern and legacy fields set, like a browser does.
 */
const CODES = { Enter: 13, Escape: 27, ArrowDown: 40, ArrowUp: 38, Tab: 9, Backspace: 8, F1: 112, '/': 191, '?': 191 }

function fire(el, type, key, mods = {}) {
  const keyCode = CODES[key] ?? (key.length === 1 ? key.toUpperCase().charCodeAt(0) : 0)
  const ev = new KeyboardEvent(type, { key, code: key, bubbles: true, cancelable: true, composed: true, ...mods })
  // KeyboardEvent ignores keyCode / which in its init; define them as a browser would.
  Object.defineProperty(ev, 'keyCode', { get: () => keyCode })
  Object.defineProperty(ev, 'which', { get: () => keyCode })
  return el.dispatchEvent(ev)
}

/**
 * Press `key` (default Enter) on `el`, or on the focused element.
 * `mods`: { altKey, ctrlKey, shiftKey, metaKey } for shortcuts (Mousetrap also reads keyCode).
 */
export async function pressKey(el, key = 'Enter', mods = {}) {
  const target = el || document.activeElement || document.body
  target.focus?.()
  fire(target, 'keydown', key, mods)
  if (key === 'Enter') fire(target, 'keypress', key, mods)
  fire(target, 'keyup', key, mods)
  await new Promise((r) => setTimeout(r, 50))
}

export const pressEnter = (el) => pressKey(el, 'Enter')
