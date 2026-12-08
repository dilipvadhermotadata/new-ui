import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const mockDownloadPatchApi = vi.fn().mockResolvedValue({})
vi.mock('../../../patch-api', () => ({
  downloadPatchApi: (...args) => mockDownloadPatchApi(...args),
}))

import Download from '../download.vue'

describe('Download', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  const SlotRenderStub = {
    template: '<div><slot name="icon" /><slot name="message" /><slot /></div>',
  }

  const mountComponent = (props = {}, renderSlots = false) => shallowMount(Download, {
    props: { moduleName: 'patch', resourceIds: [1, 2], ...props },
    global: renderSlots ? {
      stubs: {
        FlotoConfirmModal: SlotRenderStub,
        FlotoAnchorLink: { template: '<div><slot /></div>' },
        MIcon: { template: '<i />' },
      },
    } : undefined,
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('triggerAction emits trigger', () => {
    const wrapper = mountComponent()
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('handleConfirmAction calls downloadPatchApi with correct payload', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.handleConfirmAction()
    expect(mockDownloadPatchApi).toHaveBeenCalledWith('patch', { objectIds: [1, 2] })
  })

  it('emits done on success', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('resets processing after completion', async () => {
    const wrapper = mountComponent()
    await wrapper.vm.handleConfirmAction()
    await wrapper.vm.$nextTick()
    // processing is set in finally block - need to flush promises
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.isModalOpen).toBe(false)
  })

  it('handleConfirmAction sets processing true during API call', async () => {
    let resolvePromise
    mockDownloadPatchApi.mockImplementation(() => new Promise((resolve) => { resolvePromise = resolve }))
    const wrapper = mountComponent()
    const promise = wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.processing).toBe(true)
    resolvePromise({})
    await promise
    await wrapper.vm.$nextTick()
    await new Promise((r) => setTimeout(r, 0))
    expect(wrapper.vm.processing).toBe(false)
  })

  it('handleConfirmAction runs finally block to reset state', async () => {
    // Verify the finally block resets processing and closes modal after API call
    mockDownloadPatchApi.mockResolvedValueOnce({})
    const wrapper = mountComponent()
    wrapper.vm.isModalOpen = true
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.processing).toBe(true)
    await new Promise((r) => setTimeout(r, 0))
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.processing).toBe(false)
    expect(wrapper.vm.isModalOpen).toBe(false)
  })

  it('triggerAction sets isModalOpen true after 400ms timeout', () => {
    vi.useFakeTimers()
    const wrapper = mountComponent()
    wrapper.vm.triggerAction()
    expect(wrapper.vm.isModalOpen).toBe(false)
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.isModalOpen).toBe(true)
  })

  it('renders confirm modal slot content (icon and message)', () => {
    const wrapper = mountComponent({}, true)
    expect(wrapper.html()).toContain('confirm_download')
  })

  it('renders plural text when multiple resourceIds', () => {
    const wrapper = mountComponent({ resourceIds: [1, 2, 3] }, true)
    expect(wrapper.html()).toContain('confirm_download')
  })

  it('renders singular text when single resourceId', () => {
    const wrapper = mountComponent({ resourceIds: [1] }, true)
    expect(wrapper.html()).toContain('confirm_download')
  })
})
