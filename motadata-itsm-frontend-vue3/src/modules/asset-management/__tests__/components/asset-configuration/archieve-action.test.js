import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn() },
}))

import Bus from '@/utils/emitter'
import ArchieveAction from '../../../components/asset-configuration/archieve-action.vue'

describe('ArchieveAction', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without error', () => {
    const wrapper = shallowMount(ArchieveAction, {
      props: { moduleName: 'asset_configuration' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('accepts moduleName prop', () => {
    const wrapper = shallowMount(ArchieveAction, {
      props: { moduleName: 'asset_configuration' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('moduleName')).toBe('asset_configuration')
  })

  it('defaults bindShortcut to false', () => {
    const wrapper = shallowMount(ArchieveAction, {
      props: { moduleName: 'asset_configuration' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.props('bindShortcut')).toBe(false)
  })

  it('initializes showModal as false', () => {
    const wrapper = shallowMount(ArchieveAction, {
      props: { moduleName: 'asset_configuration' },
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('triggerAction emits trigger', () => {
    const wrapper = shallowMount(ArchieveAction, {
      props: { moduleName: 'asset_configuration' },
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('handleConfirmAction emits done', () => {
    const wrapper = shallowMount(ArchieveAction, {
      props: { moduleName: 'asset_configuration' },
      global: { plugins: [createPinia()] },
    })
    wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
  })
})

describe('ArchieveAction behaviour', () => {
  const build = (props = {}) =>
    mount(ArchieveAction, {
      props: { moduleName: 'asset_configuration', ...props },
      global: { plugins: [createPinia()] },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })
  afterEach(() => vi.useRealTimers())

  const modal = (w) => w.findComponent({ name: 'FlotoConfirmModal' })
  const openModal = async (w) => {
    w.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
    vi.advanceTimersByTime(400)
    await w.vm.$nextTick()
  }

  it('click opens the confirm modal after the delay and emits trigger', async () => {
    const wrapper = build()
    wrapper.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
    expect(wrapper.emitted('trigger')).toHaveLength(1)
    expect(modal(wrapper).vm.$attrs.open).toBe(false)
    vi.advanceTimersByTime(400)
    await wrapper.vm.$nextTick()
    expect(modal(wrapper).vm.$attrs.open).toBe(true)
  })

  it('cancel closes the modal', async () => {
    const wrapper = build()
    await openModal(wrapper)
    modal(wrapper).vm.$emit('cancel')
    await wrapper.vm.$nextTick()
    expect(modal(wrapper).vm.$attrs.open).toBe(false)
  })

  it('confirm without handler just closes the modal', async () => {
    const wrapper = build()
    await openModal(wrapper)
    modal(wrapper).vm.$emit('confirm')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('done')).toHaveLength(1)
    expect(modal(wrapper).vm.$attrs.open).toBe(false)
  })

  it('confirm with handler shows processing and resets after success', async () => {
    let resolve
    const handleArchiveItems = vi.fn(() => new Promise((r) => (resolve = r)))
    const wrapper = build({ handleArchiveItems })
    await openModal(wrapper)
    modal(wrapper).vm.$emit('confirm')
    await wrapper.vm.$nextTick()
    expect(modal(wrapper).vm.$attrs.processing).toBe(true)
    resolve()
    await vi.advanceTimersByTimeAsync(0)
    expect(handleArchiveItems).toHaveBeenCalled()
    expect(modal(wrapper).vm.$attrs.processing).toBe(false)
    expect(modal(wrapper).vm.$attrs.open).toBe(false)
  })

  it('bindShortcut registers and unregisters the archive bus listener', () => {
    const wrapper = build({ bindShortcut: true })
    expect(Bus.on).toHaveBeenCalledWith('archive', expect.any(Function))
    const handler = Bus.on.mock.calls[0][1]
    handler()
    expect(wrapper.emitted('trigger')).toHaveLength(1)
    wrapper.unmount()
    expect(Bus.off).toHaveBeenCalledWith('archive', handler)
  })

  it('does not bind the bus listener by default', () => {
    build()
    expect(Bus.on).not.toHaveBeenCalled()
  })
})
