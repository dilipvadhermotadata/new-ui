import { ref, watch } from 'vue'
import { SHORTCUTS, useScopedShortcuts } from '@/composables/keyboard/shortcuts.js'

/**
 * Binds a graph's shortcut scope to its canvas. The bare-letter combos these
 * scopes use would fight the page behind them, so the scope stays inactive
 * until the canvas actually holds the focus or the pointer.
 *
 * Spread `canvasListeners` onto the canvas root with `v-on`. `getCanvasEl`
 * returns that root element — the canvas usually lives inside <GraphShell>,
 * so the host cannot hold a plain template ref to it.
 */
export function useGraphShortcutScope(name, handlers, getCanvasEl = () => null) {
  const focusWithin = ref(false)
  const pointerWithin = ref(false)

  const scope = useScopedShortcuts(name, handlers)

  // flush: 'sync' — post-flush lands after a key pressed in the same tick as the
  // focus (click-then-type), and the scope silently drops that first keypress.
  watch(
    [focusWithin, pointerWithin],
    ([focused, hovered]) => {
      if (focused || hovered) scope.activate()
      else scope.deactivate()
    },
    { flush: 'sync' }
  )

  const canvasListeners = {
    focusin: () => (focusWithin.value = true),
    focusout: () => (focusWithin.value = false),
    pointerenter: () => (pointerWithin.value = true),
    pointerleave: () => (pointerWithin.value = false),
  }

  // Escape should give the canvas back to the page, but only if it holds focus.
  const blurWithin = () => {
    if (getCanvasEl()?.contains(document.activeElement)) document.activeElement.blur()
  }

  return { canvasListeners, blurWithin, scope }
}

// This graph's keys only — never the detail page's, which is still active behind.
export const helpScopesFor = (name) => [name, ...(SHORTCUTS[name]?.helpWith || [])]
