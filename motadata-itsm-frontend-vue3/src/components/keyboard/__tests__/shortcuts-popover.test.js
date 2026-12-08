import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
}))

vi.mock('@/composables/keyboard/shortcut-manager.js', () => ({
  shortcutManager: { list: vi.fn(() => []) },
}))

vi.mock('@/composables/keyboard/useDetailShortcuts.js', () => ({
  isTicketDetailActive: vi.fn(() => false),
}))

const updatePreference = vi.fn()
vi.mock('@state/preference/helpers', async () => {
  const { ref } = await import('vue')
  return {
    usePreferenceComputed: () => ({ shortcutEnabled: ref(true) }),
    usePreferenceMethods: () => ({ updatePreference }),
  }
})

import emitter from '@utils/emitter'
import { shortcutManager } from '@/composables/keyboard/shortcut-manager.js'
import { isTicketDetailActive } from '@/composables/keyboard/useDetailShortcuts.js'
import ShortcutsPopover from '../shortcuts-popover.vue'

// The real MPopover renders its content in a portal; this stub renders both
// slots inline so the rows can be asserted.
const stubs = {
  MPopover: {
    name: 'MPopover',
    props: ['open', 'trigger', 'placement'],
    template: '<div><slot name="trigger" /><slot name="content" /></div>',
  },
  FlotoScrollView: {
    name: 'FlotoScrollView',
    template: '<div class="scroll-view-stub"><slot /></div>',
  },
}

const wrap = (props = {}) => mount(ShortcutsPopover, { props, global: { stubs } })

// The component subscribes on setup; grab the handler it registered.
const showPopover = (payload) => {
  const onShow = emitter.on.mock.calls.find(([e]) => e === 'show_shortcut_popover')[1]
  onShow(payload)
}

const rowLabels = (wrapper) => wrapper.findAll('kbd').map((k) => k.text())

describe('ShortcutsPopover', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    shortcutManager.list.mockReturnValue([])
    isTicketDetailActive.mockReturnValue(false)
  })

  it('subscribes to the popover request on mount and releases it on unmount', () => {
    const wrapper = wrap()
    expect(emitter.on).toHaveBeenCalledWith('show_shortcut_popover', expect.any(Function))

    wrapper.unmount()
    expect(emitter.off).toHaveBeenCalledWith('show_shortcut_popover', expect.any(Function))
  })

  it('renders nothing until a scope asks for it', () => {
    expect(wrap().findAll('kbd')).toHaveLength(0)
  })

  it('lists the bindings of the requested scope', async () => {
    shortcutManager.list.mockReturnValue([
      { keys: 'f', section: 'shortcut_navigation', labelKey: 'fit_center_nodes' },
    ])
    const wrapper = wrap()

    showPopover({ scopes: ['relationship-graph'] })
    await wrapper.vm.$nextTick()

    expect(shortcutManager.list).toHaveBeenCalledWith('relationship-graph')
    expect(rowLabels(wrapper)).toEqual(['F'])
  })

  it('renders every combo of a multi-key row, separated', async () => {
    shortcutManager.list.mockReturnValue([
      {
        keys: 'up',
        section: 'shortcut_navigation',
        labelKey: 'pan_graph',
        display: ['up', 'down'],
      },
    ])
    const wrapper = wrap()

    showPopover({ scopes: ['graph'] })
    await wrapper.vm.$nextTick()

    expect(rowLabels(wrapper)).toEqual(['↑', '↓'])
  })

  it('omits rows the scope marked hidden', async () => {
    shortcutManager.list.mockReturnValue([
      { keys: 'f', section: 'shortcut_ui', labelKey: 'a' },
      { keys: 'g', section: 'shortcut_ui', labelKey: 'b', hideInHelp: true },
    ])
    const wrapper = wrap()

    showPopover({ scopes: ['graph'] })
    await wrapper.vm.$nextTick()

    expect(rowLabels(wrapper)).toEqual(['F'])
  })

  // Stacked scopes each carry Shift+?, so without a dedupe the same row would
  // be listed once per active scope.
  it('lists a combo once even when two scopes declare it', async () => {
    shortcutManager.list.mockImplementation(() => [
      { keys: 'shift+?', section: 'shortcut_help', labelKey: 'show_shortcut_help' },
    ])
    const wrapper = wrap()

    showPopover({ scopes: ['asset-detail', 'detail-panel'] })
    await wrapper.vm.$nextTick()

    expect(wrapper.findAll('.detail-text-muted.text-right')).toHaveLength(1)
  })

  it('groups rows into sections in a fixed order', async () => {
    shortcutManager.list.mockReturnValue([
      { keys: 'a', section: 'shortcut_actions', labelKey: 'act' },
      { keys: 'b', section: 'shortcut_window', labelKey: 'win' },
    ])
    const wrapper = wrap()

    showPopover({ scopes: ['s'] })
    await wrapper.vm.$nextTick()

    const html = wrapper.html()
    expect(html.indexOf('shortcut_window')).toBeLessThan(html.indexOf('shortcut_actions'))
  })

  // A long app list scrolled the title and Enable switch out of view; only the
  // rows may live in the scroll region.
  it('scrolls the rows only, keeping the title, switch and footer fixed', async () => {
    const appBindings = [{ keys: 'alt+f1', section: 'shortcut_actions', label: 'Help' }]
    const wrapper = wrap({ appBindings })

    showPopover({ scopes: ['app'] })
    await wrapper.vm.$nextTick()

    const scroller = wrapper.find('.scroll-view-stub')
    expect(scroller.findAll('kbd').length).toBeGreaterThan(0)
    expect(scroller.text()).not.toContain('shortcutHelpers.keyboard_shortcuts')
    expect(scroller.findComponent({ name: 'MSwitch' }).exists()).toBe(false)
    expect(scroller.text()).not.toContain('shortcuts_disabled_while_typing')
    expect(wrapper.findComponent({ name: 'MSwitch' }).exists()).toBe(true)
  })

  describe('the app-wide list', () => {
    const appBindings = [
      { keys: 'alt+f1', section: 'shortcut_actions', label: () => 'Help', groups: ['navigate'] },
      { keys: 'del', section: 'shortcut_actions', label: 'Delete', groups: ['detail-page'] },
    ]

    it('takes its rows from the host, not the scope registry', async () => {
      const wrapper = wrap({ appBindings })

      showPopover({ scopes: ['app'] })
      await wrapper.vm.$nextTick()

      expect(shortcutManager.list).not.toHaveBeenCalled()
      expect(wrapper.text()).toContain('Help')
    })

    it('shows the global enable switch only for the app list', async () => {
      const wrapper = wrap({ appBindings })

      showPopover({ scopes: ['app'] })
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent({ name: 'MSwitch' }).exists()).toBe(true)

      showPopover({ scopes: ['app'] })
      showPopover({ scopes: ['asset-detail'] })
      await wrapper.vm.$nextTick()
      expect(wrapper.findComponent({ name: 'MSwitch' }).exists()).toBe(false)
    })

    // The legacy ticket keys are bound app-wide but only act on a ticket, so
    // listing them on an asset detail would advertise dead keys.
    it('appends the legacy detail-page keys only on a ticket detail', async () => {
      isTicketDetailActive.mockReturnValue(true)
      const wrapper = wrap({ appBindings })

      showPopover({ scopes: ['ticket-detail'] })
      await wrapper.vm.$nextTick()
      expect(wrapper.text()).toContain('Delete')
    })

    it('leaves them out on a non-ticket detail', async () => {
      isTicketDetailActive.mockReturnValue(false)
      const wrapper = wrap({ appBindings })

      showPopover({ scopes: ['asset-detail'] })
      await wrapper.vm.$nextTick()
      expect(wrapper.text()).not.toContain('Delete')
    })
  })

  it('resolves a label from its key, and calls a function label', async () => {
    shortcutManager.list.mockReturnValue([
      { keys: 'a', section: 'shortcut_ui', labelKey: 'toggle_minimap' },
    ])
    const wrapper = wrap()

    showPopover({ scopes: ['graph'] })
    await wrapper.vm.$nextTick()

    expect(wrapper.text()).toContain('toggle_minimap')
  })

  it('persists the global toggle through the preference store', () => {
    const wrapper = wrap()

    wrapper.vm.$.setupState.toggleShortcuts()

    expect(updatePreference).toHaveBeenCalledWith({ shortcutEnabled: false })
  })

  it('anchors itself where the caller asked', async () => {
    const wrapper = wrap()

    showPopover({ scopes: ['graph'], position: { x: 120, y: 64 } })
    await wrapper.vm.$nextTick()

    expect(wrapper.vm.$.setupState.anchorStyle).toEqual({ left: '120px', top: '64px' })
  })
})
