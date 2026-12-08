import { describe, it, expect, vi, beforeEach } from 'vitest'

const scope = { activate: vi.fn(), deactivate: vi.fn() }

vi.mock('@/composables/keyboard/shortcuts.js', async (importOriginal) => ({
  ...(await importOriginal()),
  useScopedShortcuts: vi.fn(() => scope),
}))

import { ref } from 'vue'
import { mount } from '@vue/test-utils'
import { useScopedShortcuts, SHORTCUTS } from '@/composables/keyboard/shortcuts.js'
import { useGraphShortcutScope, helpScopesFor } from '../use-graph-shortcuts.js'

// Mirrors a real host: the canvas element is reached through a ref, because in
// production it lives inside <GraphShell> rather than in the host's own template.
const host = (handlers = {}) => ({
  template: '<div ref="canvasEl" v-on="canvasListeners"><input /></div>',
  setup() {
    const canvasEl = ref(null)
    return {
      canvasEl,
      ...useGraphShortcutScope('superseded-graph', handlers, () => canvasEl.value),
    }
  },
})

const mountHost = (handlers) => mount(host(handlers), { attachTo: document.body })

describe('useGraphShortcutScope', () => {
  beforeEach(() => vi.clearAllMocks())

  it('registers the handlers under the scope it was given', () => {
    const handlers = { fit_center_nodes: vi.fn() }
    mountHost(handlers)
    expect(useScopedShortcuts).toHaveBeenCalledWith('superseded-graph', handlers)
  })

  // Bare letters would otherwise fire while the user types elsewhere on the page.
  it('stays inactive until the canvas takes the focus or the pointer', () => {
    mountHost()
    expect(scope.activate).not.toHaveBeenCalled()
  })

  it('activates on focus and on hover', async () => {
    const w = mountHost()
    await w.trigger('focusin')
    expect(scope.activate).toHaveBeenCalled()

    scope.activate.mockClear()
    await w.trigger('focusout')
    await w.trigger('pointerenter')
    expect(scope.activate).toHaveBeenCalled()
  })

  it('deactivates only once both the focus and the pointer are gone', async () => {
    const w = mountHost()
    await w.trigger('focusin')
    await w.trigger('pointerenter')

    scope.deactivate.mockClear()
    await w.trigger('pointerleave')
    expect(scope.deactivate).not.toHaveBeenCalled()

    await w.trigger('focusout')
    expect(scope.deactivate).toHaveBeenCalled()
  })

  it('blurs only what the canvas actually contains', async () => {
    const w = mountHost()
    const inside = w.find('input').element
    inside.focus()
    expect(document.activeElement).toBe(inside)
    w.vm.blurWithin()
    expect(document.activeElement).not.toBe(inside)

    const outside = document.createElement('input')
    document.body.appendChild(outside)
    outside.focus()
    w.vm.blurWithin()
    expect(document.activeElement).toBe(outside)
  })
})

describe('helpScopesFor', () => {
  // A graph sits inside a detail page: its popover must not list the keys behind it.
  it('lists the graph scope alone when it has no companions', () => {
    expect(helpScopesFor('superseded-graph')).toEqual(['superseded-graph'])
    expect(helpScopesFor('relationship-graph')).toEqual(['relationship-graph'])
  })

  it('adds the companion scopes a definition claims', () => {
    expect(helpScopesFor('detail')).toEqual(['detail', ...SHORTCUTS.detail.helpWith])
  })
})
