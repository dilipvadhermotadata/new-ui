import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k })),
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
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({ availableModules: { value: [] } })),
}))
vi.mock('@/constants', () => ({ default: { ASSET: 'asset', CMDB: 'cmdb' } }))
vi.mock('@/modules/asset-management/helpers/asset-ci-label', () => ({
  assetCiTitle: vi.fn(() => 'Asset/CI'),
}))

import DiscoverNewAsset from '@/modules/asset-management/components/discovery-component/action-menu-items/discover-new-asset.vue'

describe('DiscoverNewAsset', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(DiscoverNewAsset, {
      props: { handleScanNewAsset: vi.fn(() => Promise.resolve()) },
      global: { plugins: [createPinia()] },
    })
  })

  it('renders without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('showModal defaults to false', () => {
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('triggerAction emits trigger', () => {
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('confirmAddInStage calls handleConfirmAction with false', () => {
    const handleScanNewAsset = vi.fn(() => Promise.resolve())
    const w = shallowMount(DiscoverNewAsset, {
      props: { handleScanNewAsset },
      global: { plugins: [createPinia()] },
    })
    w.vm.confirmAddInStage()
    expect(handleScanNewAsset).toHaveBeenCalledWith(false)
  })

  it('currentConfirmMessage uses prop or default', () => {
    expect(wrapper.vm.currentConfirmMessage).toBeTruthy()
    const w = shallowMount(DiscoverNewAsset, {
      props: { handleScanNewAsset: vi.fn(), confirmMessage: 'Custom message' },
      global: { plugins: [createPinia()] },
    })
    expect(w.vm.currentConfirmMessage).toBe('Custom message')
  })
})

describe('DiscoverNewAsset - modal flow', () => {
  const successSlot = vi.fn()
  const cancelSlot = vi.fn()
  const ModalStub = {
    name: 'FlotoConfirmModal',
    props: ['open', 'processing'],
    emits: ['cancel', 'confirm'],
    setup(props, { slots }) {
      return () => [
        slots.icon?.(),
        slots.message?.(),
        slots.actions?.({ processing: props.processing, success: successSlot, cancel: cancelSlot }),
      ]
    },
  }
  const TooltipStub = {
    setup:
      (_, { slots }) =>
      () => [slots.trigger?.(), slots.default?.()],
  }
  const build = (props = {}) =>
    mount(DiscoverNewAsset, {
      props,
      global: {
        plugins: [createPinia()],
        stubs: { FlotoConfirmModal: ModalStub, MTooltip: TooltipStub },
      },
    })

  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders the aria label, tooltip and default confirm message', () => {
    const wrapper = build()
    expect(wrapper.findComponent({ name: 'FlotoAnchorLink' }).attributes('aria-label')).toBe(
      'discover_new_asset'
    )
    expect(wrapper.text()).toContain('ask_newly_scanned_asset')
  })

  it('clicking the link emits trigger and opens the modal after 400ms', async () => {
    const wrapper = build()
    wrapper.findComponent({ name: 'FlotoAnchorLink' }).vm.$emit('click')
    expect(wrapper.emitted('trigger')).toHaveLength(1)
    expect(wrapper.vm.showModal).toBe(false)
    await vi.advanceTimersByTimeAsync(400)
    expect(wrapper.vm.showModal).toBe(true)
    expect(wrapper.findComponent(ModalStub).props('open')).toBe(true)
  })

  it('cancel from the modal closes it', async () => {
    const wrapper = build()
    wrapper.vm.showModal = true
    wrapper.findComponent(ModalStub).vm.$emit('cancel')
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('confirm without a scan handler emits done and closes', async () => {
    const wrapper = build()
    wrapper.vm.showModal = true
    wrapper.findComponent(ModalStub).vm.$emit('confirm')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('done')).toHaveLength(1)
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('confirm with a scan handler runs it, tracks processing and closes', async () => {
    const handleScanNewAsset = vi.fn(() => Promise.resolve())
    const wrapper = build({ handleScanNewAsset })
    wrapper.vm.showModal = true
    wrapper.findComponent(ModalStub).vm.$emit('confirm')
    expect(wrapper.vm.processing).toBe(true)
    expect(handleScanNewAsset).toHaveBeenCalledWith(true)
    await vi.advanceTimersByTimeAsync(0)
    expect(wrapper.vm.processing).toBe(false)
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('action buttons call success, cancel and the add in stage path', async () => {
    const handleScanNewAsset = vi.fn(() => Promise.resolve())
    const wrapper = build({ handleScanNewAsset })
    await wrapper.find('#yes-btn').trigger('click')
    await wrapper.find('#cancel-btn').trigger('click')
    expect(successSlot).toHaveBeenCalled()
    expect(cancelSlot).toHaveBeenCalled()
    await wrapper.find('#no-addinstage-btn').trigger('click')
    expect(handleScanNewAsset).toHaveBeenCalledWith(false)
  })

  it('hides the secondary buttons while processing', async () => {
    const wrapper = build({ handleScanNewAsset: () => new Promise(() => {}) })
    wrapper.findComponent(ModalStub).vm.$emit('confirm')
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#no-addinstage-btn').exists()).toBe(false)
    expect(wrapper.find('#cancel-btn').exists()).toBe(false)
  })

  it('uses the supplied confirm message and treats missing license modules as none', () => {
    const wrapper = build({ confirmMessage: 'Custom?' })
    expect(wrapper.text()).toContain('Custom?')
    expect(wrapper.vm.hasAssetModule).toBe(false)
  })
})
