import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const { mockCreateManufacturerCatalogApi } = vi.hoisted(() => ({
  mockCreateManufacturerCatalogApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@/modules/asset-management/api/manufacturer-catalog-api', () => ({
  createManufacturerCatalogApi: mockCreateManufacturerCatalogApi,
}))
vi.mock('@/modules/asset-management/components/manufacturer-catalog-form.vue', () => ({
  default: { name: 'ManufacturerCatalogForm', template: '<div />', props: ['formData'] },
}))

import ManufacturerDrawer from '../manufacturer-drawer.vue'

const mountDrawer = () =>
  shallowMount(ManufacturerDrawer, {
    global: {
      stubs: {
        FlotoAnchorLink: { name: 'FlotoAnchorLink', template: '<div class="stub-FlotoAnchorLink" @click="$emit(\'click\')"><slot /></div>', emits: ['click'] },
        FlotoDrawerForm: { name: 'FlotoDrawerForm', template: '<div class="stub-FlotoDrawerForm"><slot /></div>', props: ['open'], emits: ['cancel', 'submit'] },
      },
    },
  })

describe('ManufacturerDrawer', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('renders without errors', () => {
    expect(mountDrawer().exists()).toBe(true)
  })

  it('drawer is closed initially', () => {
    const wrapper = mountDrawer()
    const drawer = wrapper.findComponent({ name: 'FlotoDrawerForm' })
    expect(drawer.props('open')).toBe(false)
  })

  it('trigger opens drawer after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = mountDrawer()
    wrapper.vm.$.setupState.trigger()
    vi.advanceTimersByTime(500)
    await flushPromises()
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(true)
    vi.useRealTimers()
  })

  it('cancelAction closes drawer', () => {
    const wrapper = mountDrawer()
    wrapper.vm.$.setupState.isDrawerOpen = true
    wrapper.vm.$.setupState.cancelAction()
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
  })

  it('handleCreateManufacturer calls API and closes drawer', async () => {
    const wrapper = mountDrawer()
    wrapper.vm.$.setupState.isDrawerOpen = true
    await wrapper.vm.$.setupState.handleCreateManufacturer()
    await flushPromises()
    expect(mockCreateManufacturerCatalogApi).toHaveBeenCalled()
    expect(wrapper.vm.$.setupState.isDrawerOpen).toBe(false)
  })

  it('handleCreateManufacturer emits refresh event', async () => {
    const wrapper = mountDrawer()
    await wrapper.vm.$.setupState.handleCreateManufacturer()
    await flushPromises()
    expect(wrapper.emitted('refresh')).toBeTruthy()
  })

  it('trigger resets formData', async () => {
    vi.useFakeTimers()
    const wrapper = mountDrawer()
    wrapper.vm.$.setupState.formData.name = 'Test'
    wrapper.vm.$.setupState.trigger()
    vi.advanceTimersByTime(500)
    await flushPromises()
    expect(wrapper.vm.$.setupState.formData.name).toBeUndefined()
    vi.useRealTimers()
  })
})
