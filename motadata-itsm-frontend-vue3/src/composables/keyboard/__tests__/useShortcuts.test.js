import { describe, it, expect, vi, beforeEach } from 'vitest'
import { defineComponent, h, KeepAlive, ref } from 'vue'
import { mount } from '@vue/test-utils'

vi.mock('../shortcut-manager.js', () => ({
  shortcutManager: {
    register: vi.fn(),
    unregister: vi.fn(),
    setActive: vi.fn(),
  },
}))

import { shortcutManager } from '../shortcut-manager.js'
import { useShortcuts } from '../useShortcuts.js'

const BINDINGS = [{ keys: 'f', handler: vi.fn() }]

const host = (options = {}) =>
  defineComponent({
    name: 'ShortcutHost',
    setup() {
      const scope = useShortcuts('demo', BINDINGS, options)
      return { scope }
    },
    render: () => h('div'),
  })

describe('useShortcuts', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('registers the scope on mount with its priority and bindings', () => {
    mount(host({ priority: 30 }))

    expect(shortcutManager.register).toHaveBeenCalledWith('demo', {
      priority: 30,
      bindings: BINDINGS,
      active: true,
    })
  })

  it('defaults to priority 10 and active', () => {
    mount(host())

    expect(shortcutManager.register).toHaveBeenCalledWith(
      'demo',
      expect.objectContaining({ priority: 10, active: true })
    )
  })

  it('registers inactive when the host drives activation itself', () => {
    mount(host({ active: false }))

    expect(shortcutManager.register).toHaveBeenCalledWith(
      'demo',
      expect.objectContaining({ active: false })
    )
  })

  it('unregisters on unmount, so a torn-down page stops answering keys', () => {
    mount(host()).unmount()

    expect(shortcutManager.unregister).toHaveBeenCalledWith('demo')
  })

  it('returns activate/deactivate handles for the host', () => {
    const wrapper = mount(host({ active: false }))

    wrapper.vm.scope.activate()
    expect(shortcutManager.setActive).toHaveBeenLastCalledWith('demo', true)

    wrapper.vm.scope.deactivate()
    expect(shortcutManager.setActive).toHaveBeenLastCalledWith('demo', false)
  })

  // In split view the hidden record stays mounted inside KeepAlive. It must
  // fall silent, or two details answer the same key.
  it('deactivates when cached by KeepAlive and restores on reactivation', async () => {
    const Host = host()
    const shown = ref(true)
    const wrapper = mount(
      defineComponent({
        render: () => h(KeepAlive, null, { default: () => (shown.value ? h(Host) : h('div')) }),
      })
    )

    shown.value = false
    await wrapper.vm.$nextTick()
    expect(shortcutManager.setActive).toHaveBeenLastCalledWith('demo', false)

    shown.value = true
    await wrapper.vm.$nextTick()
    expect(shortcutManager.setActive).toHaveBeenLastCalledWith('demo', true)
  })

  // A scope the host keeps inactive must not wake up just because KeepAlive
  // brought it back — it re-registers with its own `active` value.
  it('honours active:false when reactivated', async () => {
    const Host = host({ active: false })
    const shown = ref(true)
    const wrapper = mount(
      defineComponent({
        render: () => h(KeepAlive, null, { default: () => (shown.value ? h(Host) : h('div')) }),
      })
    )

    shown.value = false
    await wrapper.vm.$nextTick()
    shown.value = true
    await wrapper.vm.$nextTick()

    expect(shortcutManager.setActive).toHaveBeenLastCalledWith('demo', false)
  })
})
