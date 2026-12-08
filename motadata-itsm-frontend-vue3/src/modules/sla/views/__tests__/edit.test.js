import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { moduleName: 'request', id: '1' }, query: {}, meta: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn((mod, route, opts) => ({ name: `${mod}.${route || 'list'}`, ...opts })),
  }),
}))
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    SERVICE_CATALOG: 'service_catalog',
  },
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: ['request', 'customSLA'] },
  }),
}))
vi.mock('../../sla-api', () => ({
  getSupportDataApi: vi.fn(() => Promise.resolve({ qualifications: [], actions: [] })),
  getSlaApi: vi.fn(() =>
    Promise.resolve({ id: 1, name: 'Test SLA', moduleName: 'request', canEdit: true })
  ),
  updateSlaApi: vi.fn(() => Promise.resolve({ id: 1 })),
}))
vi.mock('../../components/sla-form.vue', () => ({
  default: { template: '<div />', name: 'SlaForm' },
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import EditSla from '../../views/edit.vue'

function mount() {
  return shallowMount(EditSla)
}

describe('EditSla', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without error', () => {
    expect(mount().exists()).toBe(true)
  })

  it('loading starts as true', () => {
    const wrapper = mount()
    expect(wrapper.vm.loading).toBe(true)
  })

  it('processing starts as false', () => {
    const wrapper = mount()
    expect(wrapper.vm.processing).toBe(false)
  })

  it('pendingChanges starts as null', () => {
    const wrapper = mount()
    expect(wrapper.vm.pendingChanges).toBeNull()
  })

  it('defaultSla is populated after getSla resolves', async () => {
    const wrapper = mount()
    await flushPromises()
    expect(wrapper.vm.defaultSla.id).toBe(1)
    expect(wrapper.vm.defaultSla.name).toBe('Test SLA')
  })

  it('loading becomes false after data is fetched', async () => {
    const wrapper = mount()
    await flushPromises()
    expect(wrapper.vm.loading).toBe(false)
  })

  it('handleSave sets pendingChanges to sla data', async () => {
    const wrapper = mount()
    await flushPromises()
    const slaData = { id: 1, name: 'Updated' }
    wrapper.vm.handleSave(slaData)
    expect(wrapper.vm.pendingChanges).toEqual(slaData)
  })

  it('backRoute points to sla.list for request module', async () => {
    const wrapper = mount()
    await flushPromises()
    const route = wrapper.vm.backRoute
    expect(route.name).toContain('sla')
  })

  it('handleConfirmUpdate calls updateSlaApi with pending changes', async () => {
    const { updateSlaApi } = await import('../../sla-api')
    const wrapper = mount()
    await flushPromises()
    wrapper.vm.pendingChanges = { id: 1, moduleName: 'request', name: 'Updated' }
    await wrapper.vm.handleConfirmUpdate()
    await flushPromises()
    expect(updateSlaApi).toHaveBeenCalledWith('request', expect.objectContaining({ id: 1 }))
  })

  it('handleConfirmUpdate clears pendingChanges after update', async () => {
    const wrapper = mount()
    await flushPromises()
    wrapper.vm.pendingChanges = { id: 1, moduleName: 'request' }
    await wrapper.vm.handleConfirmUpdate()
    await flushPromises()
    expect(wrapper.vm.pendingChanges).toBeNull()
  })
})
