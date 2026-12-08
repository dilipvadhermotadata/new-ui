import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

vi.mock('@components/custom-icon/custom-icon.vue', () => ({
  default: { name: 'CustomIcon', template: '<div />', props: ['name', 'size'] },
}))

vi.mock('../../helpers/asset-type', () => ({
  getAssetTypeRestFromModule: {
    asset_hardware: 'asset_hardware',
    cmdb: 'cmdb',
    asset_non_it: 'asset_non_it',
  },
}))

vi.mock('@/constants', () => ({
  default: {
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CMDB: 'cmdb',
    ASSET: 'asset',
  },
}))

import MoveToStage from '../../components/action-menu-items/move-to-stage.vue'

describe('MoveToStage', () => {
  let wrapper

  const defaultProps = {
    moduleName: 'asset_hardware',
  }

  const createWrapper = (props = {}) => {
    return shallowMount(MoveToStage, {
      props: { ...defaultProps, ...props },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    wrapper = createWrapper()
  })

  it('renders without error', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('renders FlotoAnchorLink', () => {
    const anchor = wrapper.findComponent({ name: 'FlotoAnchorLink' })
    expect(anchor.exists()).toBe(true)
  })

  it('renders FlotoConfirmModal', () => {
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    expect(modal.exists()).toBe(true)
  })

  it('showModal is false initially', () => {
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('processing is false initially', () => {
    expect(wrapper.vm.processing).toBe(false)
  })

  it('emits trigger on triggerAction', () => {
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('shows modal after 400ms on triggerAction', () => {
    vi.useFakeTimers()
    wrapper.vm.triggerAction()
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showModal).toBe(true)
    vi.useRealTimers()
  })

  it('emits done on handleConfirmAction', () => {
    wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('closes modal when no handleMoveToStage provided', () => {
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('calls handleMoveToStage with inReview=true for non-cmdb module', async () => {
    const handleMoveToStage = vi.fn().mockResolvedValue()
    wrapper = createWrapper({ handleMoveToStage, moduleName: 'asset_hardware' })
    await wrapper.vm.handleConfirmAction()
    expect(handleMoveToStage).toHaveBeenCalledWith(expect.objectContaining({ inReview: true }))
  })

  it('calls handleMoveToStage with ciInReview=true for cmdb module', async () => {
    const handleMoveToStage = vi.fn().mockResolvedValue()
    wrapper = createWrapper({ handleMoveToStage, moduleName: 'cmdb' })
    await wrapper.vm.handleConfirmAction()
    expect(handleMoveToStage).toHaveBeenCalledWith(expect.objectContaining({ ciInReview: true }))
  })

  it('sets processing=true when handleMoveToStage is running', async () => {
    let resolvePromise
    const handleMoveToStage = vi.fn().mockReturnValue(
      new Promise((r) => {
        resolvePromise = r
      })
    )
    wrapper = createWrapper({ handleMoveToStage })
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.processing).toBe(true)
    resolvePromise()
    await vi.dynamicImportSettled()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('sets showModal to false when FlotoConfirmModal emits cancel', async () => {
    wrapper.vm.showModal = true
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    await modal.vm.$emit('cancel')
    expect(wrapper.vm.showModal).toBe(false)
  })
})
