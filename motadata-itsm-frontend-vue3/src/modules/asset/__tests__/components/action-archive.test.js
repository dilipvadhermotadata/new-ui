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

vi.mock('@utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn() },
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

import Archive from '../../components/action-menu-items/archive.vue'

describe('Archive', () => {
  let wrapper

  const defaultProps = {
    moduleName: 'asset_hardware',
  }

  const createWrapper = (props = {}) => {
    return shallowMount(Archive, {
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

  it('has correct component name', () => {
    expect(wrapper.vm.$options.name).toBe('Archive')
  })

  it('renders FlotoAnchorLink', () => {
    const anchor = wrapper.findComponent({ name: 'FlotoAnchorLink' })
    expect(anchor.exists()).toBe(true)
  })

  it('renders MIcon with archive icon', () => {
    const icon = wrapper.findComponent({ name: 'MIcon' })
    expect(icon.exists()).toBe(true)
  })

  it('renders action-menu-text span', () => {
    const span = wrapper.find('.action-menu-text')
    expect(span.exists()).toBe(true)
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

  it('archiveAgent is true initially', () => {
    expect(wrapper.vm.archiveAgent).toBe(true)
  })

  it('emits trigger on triggerAction', () => {
    wrapper.vm.triggerAction()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('shows modal after timeout on triggerAction', () => {
    vi.useFakeTimers()
    wrapper.vm.triggerAction()
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.showModal).toBe(true)
    vi.useRealTimers()
  })

  it('emits done with archiveAgent value on handleConfirmAction', () => {
    wrapper.vm.handleConfirmAction()
    expect(wrapper.emitted('done')).toBeTruthy()
    expect(wrapper.emitted('done')[0]).toEqual([true])
  })

  it('closes modal when no handleArchiveItems provided', () => {
    wrapper.vm.showModal = true
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('calls handleArchiveItems when provided and sets processing', async () => {
    const handleArchiveItems = vi.fn().mockResolvedValue()
    wrapper = createWrapper({ handleArchiveItems })
    await wrapper.vm.handleConfirmAction()
    expect(handleArchiveItems).toHaveBeenCalledWith(true)
  })

  it('sets processing=true and resets after handleArchiveItems resolves', async () => {
    let resolvePromise
    const handleArchiveItems = vi.fn().mockReturnValue(
      new Promise((r) => {
        resolvePromise = r
      })
    )
    wrapper = createWrapper({ handleArchiveItems })
    wrapper.vm.handleConfirmAction()
    expect(wrapper.vm.processing).toBe(true)
    resolvePromise()
    await vi.dynamicImportSettled()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('showWarning is true for asset_hardware non-detail', () => {
    wrapper = createWrapper({ moduleName: 'asset_hardware', isDetail: false })
    expect(wrapper.vm.showWarning).toBe(true)
  })

  it('showWarning is false for non-hardware module', () => {
    wrapper = createWrapper({ moduleName: 'asset_software', isDetail: false })
    expect(wrapper.vm.showWarning).toBe(false)
  })

  it('showWarning is true for asset_hardware detail with agent origin', () => {
    wrapper = createWrapper({ moduleName: 'asset_hardware', isDetail: true, assetOrigin: 'agent' })
    expect(wrapper.vm.showWarning).toBe(true)
  })

  it('showWarning is false for asset_hardware detail with non-agent origin', () => {
    wrapper = createWrapper({
      moduleName: 'asset_hardware',
      isDetail: true,
      assetOrigin: 'purchase',
    })
    expect(wrapper.vm.showWarning).toBe(false)
  })

  it('sets showModal to false when FlotoConfirmModal emits cancel', async () => {
    wrapper.vm.showModal = true
    const modal = wrapper.findComponent({ name: 'FlotoConfirmModal' })
    await modal.vm.$emit('cancel')
    expect(wrapper.vm.showModal).toBe(false)
  })

  it('binds Bus.on when bindShortcut is true', async () => {
    const Bus = (await import('@utils/emitter')).default
    createWrapper({ bindShortcut: true })
    expect(Bus.on).toHaveBeenCalledWith('archive', expect.any(Function))
  })

  it('does not bind Bus.on when bindShortcut is false', async () => {
    const Bus = (await import('@utils/emitter')).default
    Bus.on.mockClear()
    createWrapper({ bindShortcut: false })
    expect(Bus.on).not.toHaveBeenCalled()
  })
})
