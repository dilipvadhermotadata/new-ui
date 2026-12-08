import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { nextTick } from 'vue'

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {} }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

const mockEmitter = vi.hoisted(() => ({ on: vi.fn(), off: vi.fn() }))
vi.mock('@/utils/emitter', () => ({
  default: mockEmitter,
}))

import Archive from '../archive.vue'

describe('Archive', () => {
  const defaultProps = {
    moduleName: 'contract',
    bindShortcut: false,
    handleArchiveItems: undefined,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const mountComponent = (options = {}) =>
    shallowMount(Archive, {
      global: { plugins: [createPinia()] },
      props: { ...defaultProps },
      ...options,
    })

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes showModal as false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('initializes processing as false', () => {
    const wrapper = mountComponent()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('triggerAction emits trigger event', () => {
    const wrapper = mountComponent()
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('triggerAction sets showModal to true after setTimeout', async () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    wrapper.vm.triggerAction()
    expect(wrapper.vm.showModal).toBe(false)
    vi.advanceTimersByTime(400)
    await nextTick()
    expect(wrapper.vm.showModal).toBe(true)
    vi.useRealTimers()
  })

  it('handleConfirmAction emits done event', () => {
    const wrapper = mountComponent()
    wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('handleConfirmAction calls handleArchiveItems when provided and closes modal on resolve', async () => {
    const mockArchiveFn = vi.fn().mockResolvedValue({})
    const wrapper = mountComponent({
      props: { ...defaultProps, handleArchiveItems: mockArchiveFn },
    })
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    await nextTick()
    expect(mockArchiveFn).toHaveBeenCalled()
    expect(wrapper.vm.processing).toBe(true)
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.showModal).toBe(false)
    expect(wrapper.vm.processing).toBe(false)
  })

  it('handleConfirmAction closes modal when handleArchiveItems is NOT provided', async () => {
    const wrapper = mountComponent()
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    await nextTick()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('listens to emitter archive event when bindShortcut is true', () => {
    mountComponent({
      props: { ...defaultProps, bindShortcut: true },
    })
    expect(mockEmitter.on).toHaveBeenCalledWith('archive', expect.any(Function))
  })

  it('does NOT listen to emitter archive event when bindShortcut is false', () => {
    mountComponent({
      props: { ...defaultProps, bindShortcut: false },
    })
    expect(mockEmitter.on).not.toHaveBeenCalled()
  })
})
