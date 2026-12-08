/**
 * Test type: Component
 * Covers: components/graph/graph-help-button.vue — scope → shortcut scopes,
 * opening the shortcut help overlay.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k }),
}))

const openShortcutHelp = vi.fn()
vi.mock('@/composables/keyboard/shortcuts.js', () => ({
  openShortcutHelp: (...args) => openShortcutHelp(...args),
}))

const helpScopesFor = vi.fn((scope) => [`${scope}-scope-1`, `${scope}-scope-2`])
vi.mock('../use-graph-shortcuts.js', () => ({
  helpScopesFor: (...args) => helpScopesFor(...args),
}))

import GraphHelpButton from '../graph-help-button.vue'

const stubs = {
  MTooltip: {
    name: 'MTooltip',
    template:
      '<div class="stub-tooltip"><span class="trigger"><slot name="trigger" /></span><span class="tooltip-text"><slot /></span></div>',
  },
  MButton: {
    name: 'MButton',
    props: ['shape'],
    emits: ['click'],
    template:
      '<button :data-shape="shape" v-bind="$attrs" @click="$emit(\'click\', $event)"><slot /></button>',
  },
  MIcon: { name: 'MIcon', props: ['name'], template: '<i :data-name="name" />' },
}

describe('GraphHelpButton', () => {
  beforeEach(() => {
    openShortcutHelp.mockClear()
    helpScopesFor.mockClear()
  })

  it('resolves shortcut scopes from the scope prop on click', async () => {
    const w = mount(GraphHelpButton, { props: { scope: 'relation-graph' }, global: { stubs } })
    await w.find('button').trigger('click')
    expect(helpScopesFor).toHaveBeenCalledWith('relation-graph')
  })

  it('opens the shortcut help overlay with the resolved scopes on click', async () => {
    const w = mount(GraphHelpButton, { props: { scope: 'patch-graph' }, global: { stubs } })
    await w.find('button').trigger('click')
    expect(openShortcutHelp).toHaveBeenCalledTimes(1)
    const [, options] = openShortcutHelp.mock.calls[0]
    expect(options).toEqual({ scopes: ['patch-graph-scope-1', 'patch-graph-scope-2'] })
  })

  // It sits inside a GraphControls group, whose CSS styles direct `.icon-button` children.
  it('renders as a canvas control key, not a circle toolbar button', () => {
    const w = mount(GraphHelpButton, { props: { scope: 'x' }, global: { stubs } })
    expect(w.find('button').attributes('data-shape')).toBeUndefined()
    expect(w.find('button').classes()).toContain('icon-button')
  })

  it('marks the trigger with data-shortcut-trigger', () => {
    const w = mount(GraphHelpButton, { props: { scope: 'x' }, global: { stubs } })
    expect(w.find('button').attributes('data-shortcut-trigger')).toBeDefined()
  })

  it('shows the translated keyboard-shortcuts tooltip text', () => {
    const w = mount(GraphHelpButton, { props: { scope: 'x' }, global: { stubs } })
    expect(w.find('.tooltip-text').text()).toBe('shortcutHelpers.keyboard_shortcuts')
  })
})
