import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockPush = vi.fn()
const mockReplace = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: vi.fn() }),
  useRoute: () => ({ params: {}, query: { categoryId: '2' }, meta: {}, name: '' }),
  onBeforeRouteLeave: vi.fn(),
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({
    getModuleRoute: vi.fn((mod, route, opts) => ({ name: `${mod}.${route}`, ...opts })),
  }),
}))

const mockCreateServiceCatalogApi = vi.fn().mockResolvedValue({ id: 99 })
vi.mock('../../service-catalog-api', () => ({
  createServiceCatalogApi: (...args) => mockCreateServiceCatalogApi(...args),
}))

vi.mock('../../components/service-catalog-form.vue', () => ({
  default: { name: 'ServiceCatalogForm', template: '<div />' },
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import CreateServiceCatalog from '../create.vue'

describe('CreateServiceCatalog view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(CreateServiceCatalog)
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes defaultValue with draft status', () => {
    const wrapper = shallowMount(CreateServiceCatalog)
    expect(wrapper.vm.$.setupState.defaultValue.status).toBe('draft')
  })

  it('initializes defaultValue with categoryId from query', () => {
    const wrapper = shallowMount(CreateServiceCatalog)
    expect(wrapper.vm.$.setupState.defaultValue.categoryId).toBe(2)
  })

  it('initializes defaultValue with placeholder image', () => {
    const wrapper = shallowMount(CreateServiceCatalog)
    expect(wrapper.vm.$.setupState.defaultValue.image).toBe('/service-placeholder-1.png')
  })

  it('processing starts as false', () => {
    const wrapper = shallowMount(CreateServiceCatalog)
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('calls createServiceCatalogApi when handleCreateServiceCatalog is called', async () => {
    const wrapper = shallowMount(CreateServiceCatalog)
    await wrapper.vm.$.setupState.handleCreateServiceCatalog({ name: 'New Service' })
    await flushPromises()
    expect(mockCreateServiceCatalogApi).toHaveBeenCalledWith({ name: 'New Service' })
  })

  it('navigates to edit page after successful create', async () => {
    const wrapper = shallowMount(CreateServiceCatalog)
    await wrapper.vm.$.setupState.handleCreateServiceCatalog({ name: 'New Service' })
    await flushPromises()
    expect(mockPush).toHaveBeenCalled()
  })
})
