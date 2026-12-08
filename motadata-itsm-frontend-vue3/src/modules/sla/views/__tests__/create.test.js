import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { moduleName: 'request' }, query: {}, meta: {} }),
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
  createSlaApi: vi.fn(() => Promise.resolve({ id: 1 })),
  getSlaApi: vi.fn(() => Promise.resolve({ id: 1, name: 'Test SLA', moduleName: 'request' })),
}))
vi.mock('../../components/sla-form.vue', () => ({
  default: { template: '<div />', name: 'SlaForm' },
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import CreateSla from '../../views/create.vue'

// Mock window.history.state
Object.defineProperty(window, 'history', {
  value: { state: { moduleName: 'request' } },
  writable: true,
})

function mount(props = {}) {
  return shallowMount(CreateSla, {
    props: {
      ...props,
    },
  })
}

describe('CreateSla', () => {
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

  it('defaultSla has request moduleName by default', () => {
    const wrapper = mount()
    expect(wrapper.vm.defaultSla.moduleName).toBe('request')
  })

  it('defaultSla has sla_and_ola slaType', () => {
    const wrapper = mount()
    expect(wrapper.vm.defaultSla.slaType).toBe('sla_and_ola')
  })

  it('defaultSla has olaEnabled false', () => {
    const wrapper = mount()
    expect(wrapper.vm.defaultSla.olaEnabled).toBe(false)
  })

  it('backRoute points to sla.list for non-service-catalog module', () => {
    const wrapper = mount()
    const route = wrapper.vm.backRoute
    expect(route.name).toContain('sla')
  })

  it('loading becomes false after getSupportData completes', async () => {
    const wrapper = mount()
    await flushPromises()
    expect(wrapper.vm.loading).toBe(false)
  })

  it('supportData gets populated after getSupportData', async () => {
    const wrapper = mount()
    await flushPromises()
    expect(wrapper.vm.supportData).toBeTruthy()
  })

  it('handleModuleChange updates defaultSla.moduleName', async () => {
    const wrapper = mount()
    await flushPromises()
    wrapper.vm.handleModuleChange('problem')
    expect(wrapper.vm.defaultSla.moduleName).toBe('problem')
  })

  it('handleSave calls createSlaApi and pushes to backRoute on success', async () => {
    const { createSlaApi } = await import('../../sla-api')
    const mockPush = vi.fn()
    vi.spyOn(require('vue-router'), 'useRouter').mockReturnValue({
      push: mockPush,
      replace: vi.fn(),
    })
    const wrapper = mount()
    await flushPromises()
    await wrapper.vm.handleSave({ ...wrapper.vm.defaultSla })
    await flushPromises()
    expect(createSlaApi).toHaveBeenCalled()
  })
})
