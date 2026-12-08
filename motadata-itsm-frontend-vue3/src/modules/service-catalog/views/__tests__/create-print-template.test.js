import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockPush = vi.fn()
const mockReplace = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: vi.fn() }),
  useRoute: () => ({ params: { id: '4' }, query: {}, meta: {}, name: '' }),
  onBeforeRouteLeave: vi.fn(),
}))

vi.mock('@constants', () => ({
  default: { SERVICE_CATALOG: 'service_catalog' },
}))

const mockGetServiceCatalogApi = vi.fn().mockResolvedValue({ id: 4, name: 'Service' })
vi.mock('../../service-catalog-api', () => ({
  getServiceCatalogApi: (...args) => mockGetServiceCatalogApi(...args),
}))

vi.mock('@modules/print-template/views/create.vue', () => ({
  default: { name: 'PrintTemplateCreate', template: '<div class="print-template-create" />' },
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import CreatePrintTemplate from '../create-print-template.vue'

describe('CreatePrintTemplate view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetServiceCatalogApi.mockResolvedValue({ id: 4, name: 'Service' })
  })

  it('renders without errors', async () => {
    const wrapper = shallowMount(CreatePrintTemplate)
    await flushPromises()
    expect(wrapper.exists()).toBe(true)
  })

  it('calls getServiceCatalogApi with route param id', async () => {
    shallowMount(CreatePrintTemplate)
    await flushPromises()
    expect(mockGetServiceCatalogApi).toHaveBeenCalledWith('4')
  })

  it('renders PrintTemplateCreate component when service loaded', async () => {
    const wrapper = shallowMount(CreatePrintTemplate)
    await flushPromises()
    expect(wrapper.findComponent({ name: 'PrintTemplateCreate' }).exists()).toBe(true)
  })

  it('navigates to 404 on API error', async () => {
    mockGetServiceCatalogApi.mockRejectedValueOnce(new Error('Not found'))
    shallowMount(CreatePrintTemplate)
    await flushPromises()
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('sets parentService with fetched data', async () => {
    const wrapper = shallowMount(CreatePrintTemplate)
    await flushPromises()
    expect(wrapper.vm.$.setupState.parentService.id).toBe(4)
  })

  it('starts with loading false', () => {
    const wrapper = shallowMount(CreatePrintTemplate)
    // create-print-template initializes loading as false
    expect(wrapper.vm.$.setupState.loading).toBe(false)
  })
})
