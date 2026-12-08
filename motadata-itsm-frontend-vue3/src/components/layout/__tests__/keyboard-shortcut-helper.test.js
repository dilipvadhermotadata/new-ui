import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@utils/emitter', () => ({
  default: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

vi.mock('@/composables/keyboard/shortcut-manager', () => ({
  shortcutManager: { activeScopes: vi.fn(() => ['app']) },
}))

import emitter from '@utils/emitter'
import { shortcutManager } from '@/composables/keyboard/shortcut-manager'
import KeyboardShortcutHelper from '../keyboard-shortcut-helper.vue'

// Trigger-only component: the list itself renders in ShortcutsPopover. What
// matters here is that every entry point asks for the popover with the right
// scopes and anchor.
describe('KeyboardShortcutHelper', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    shortcutManager.activeScopes.mockReturnValue(['app'])
  })

  const clickEvent = () => ({
    currentTarget: {
      getBoundingClientRect: () => ({ left: 100, bottom: 40 }),
    },
  })

  it('renders the tooltip trigger', () => {
    // The global MTooltip stub drops named slots, so the button itself is not
    // in the DOM here — presence of the tooltip wrapper is the render check.
    const wrapper = shallowMount(KeyboardShortcutHelper)
    expect(wrapper.html()).toContain('stub-MTooltip')
  })

  it('opens the app-wide popover from the header, anchored to the button', () => {
    const wrapper = shallowMount(KeyboardShortcutHelper)
    wrapper.vm.$.setupState.openHelp(clickEvent())
    expect(emitter.emit).toHaveBeenCalledWith('show_shortcut_popover', {
      scopes: ['app'],
      position: { x: 100, y: 48 },
    })
  })

  it('header trigger ignores active page scopes without scopedHelp', () => {
    shortcutManager.activeScopes.mockReturnValue(['ticket-detail', 'app'])
    const wrapper = shallowMount(KeyboardShortcutHelper)
    wrapper.vm.$.setupState.openHelp(clickEvent())
    expect(emitter.emit.mock.calls[0][1].scopes).toEqual(['app'])
  })

  it('scopedHelp routes to the active page scopes', () => {
    shortcutManager.activeScopes.mockReturnValue(['ticket-detail', 'app'])
    const wrapper = shallowMount(KeyboardShortcutHelper, { props: { scopedHelp: true } })
    wrapper.vm.$.setupState.openHelp(clickEvent())
    expect(emitter.emit.mock.calls[0][1].scopes).toEqual(['ticket-detail'])
  })

  it('scopedHelp falls back to the app list when no page scope is active', () => {
    const wrapper = shallowMount(KeyboardShortcutHelper, { props: { scopedHelp: true } })
    wrapper.vm.$.setupState.openHelp(clickEvent())
    expect(emitter.emit.mock.calls[0][1].scopes).toEqual(['app'])
  })

  it('Alt+F1 (show_shortcut_help) opens without an anchor', () => {
    shallowMount(KeyboardShortcutHelper)
    const handler = emitter.on.mock.calls.find(([e]) => e === 'show_shortcut_help')[1]
    handler()
    expect(emitter.emit).toHaveBeenCalledWith('show_shortcut_popover', {
      scopes: ['app'],
      position: null,
    })
  })

  it('unsubscribes from show_shortcut_help on unmount', () => {
    const wrapper = shallowMount(KeyboardShortcutHelper)
    const handler = emitter.on.mock.calls.find(([e]) => e === 'show_shortcut_help')[1]
    wrapper.unmount()
    expect(emitter.off).toHaveBeenCalledWith('show_shortcut_help', handler)
  })
})
