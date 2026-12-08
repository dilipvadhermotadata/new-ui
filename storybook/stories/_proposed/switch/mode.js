/**
 * The toolbar's CODE ('before') | SUGGESTED choice as a reactive ref, read from
 * (DEV, 'dev', is handled by stories/_shared/dev-library.js and reads as CODE here)
 * html[data-design] (set by the decorator in .storybook/preview.js).
 *
 * markSwitchable(): called by everything that looks different in Suggested
 * mode (wrapped product components, "not defined" pages). It tells the toolbar
 * (.storybook/manager.js) that the current page has something to switch, so
 * the Before | Suggested switch is only offered where it changes the page.
 */
import { ref } from 'vue'
import { addons } from 'storybook/preview-api'

const read = () =>
  typeof document !== 'undefined' && document.documentElement.getAttribute('data-design') === 'suggested' ? 'suggested' : 'before'

export const designMode = ref(read())

if (typeof document !== 'undefined') {
  new MutationObserver(() => {
    const m = read()
    if (designMode.value !== m) designMode.value = m
  }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-design'] })
}

export const SWITCHABLE_EVENT = 'serviceops/design-mode/switchable'

let pending = null
/** Report that the page shown now changes between Before and Suggested. */
export function markSwitchable() {
  if (pending) return
  pending = setTimeout(() => {
    pending = null
    try {
      addons.getChannel().emit(SWITCHABLE_EVENT, true)
    } catch {
      /* no channel (e.g. outside Storybook) */
    }
  }, 50)
}
