import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/utils/emitter', () => ({ default: { on: vi.fn(), off: vi.fn() } }))

import WatchAction from '../../../components/action-menu-items/watch.vue'

describe('watch.vue', () => {
  const mount = (props = {}) =>
    shallowMount(WatchAction, { props: { isWatching: false, ...props } })

  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('emits "done" immediately when triggerAction is called (not watching)', async () => {
    const wrapper = mount({ isWatching: false })
    wrapper.vm.triggerAction()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('done')).toHaveLength(1)
  })

  it('emits "done" immediately when triggerAction is called (watching)', async () => {
    const wrapper = mount({ isWatching: true })
    wrapper.vm.triggerAction()
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('done')).toHaveLength(1)
  })

  it('emits "watch" when confirm modal is confirmed and not watching', async () => {
    const wrapper = mount({ isWatching: false })
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    await modal.vm.$emit('confirm')
    expect(wrapper.emitted('watch')).toHaveLength(1)
  })

  it('emits "unwatch" when confirm modal is confirmed and watching', async () => {
    const wrapper = mount({ isWatching: true })
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    await modal.vm.$emit('confirm')
    expect(wrapper.emitted('unwatch')).toHaveLength(1)
  })
})
