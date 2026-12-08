import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockPush = vi.fn()
const mockReplace = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: vi.fn() }),
  useRoute: () => ({ params: { id: '7' }, query: {}, meta: {}, name: '' }),
  onBeforeRouteLeave: vi.fn(),
}))

vi.mock('@constants', () => ({
  default: { SERVICE_CATALOG: 'service_catalog' },
}))

const mockGetServiceCatalogApi = vi.fn().mockResolvedValue({ id: 7, name: 'Service' })
vi.mock('../../service-catalog-api', () => ({
  getServiceCatalogApi: (...args) => mockGetServiceCatalogApi(...args),
}))

vi.mock('@modules/sla/views/create.vue', () => ({
  default: { name: 'CreateSla', template: '<div class="create-sla" />' },
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import CreateSla from '../create-sla.vue'

describe('CreateSla view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetServiceCatalogApi.mockResolvedValue({ id: 7, name: 'Service' })
  })

  it('renders without errors', async () => {
    const wrapper = shallowMount(CreateSla)
    await flushPromises()
    expect(wrapper.exists()).toBe(true)
  })

  it('calls getServiceCatalogApi with route param id', async () => {
    shallowMount(CreateSla)
    await flushPromises()
    expect(mockGetServiceCatalogApi).toHaveBeenCalledWith('7')
  })

  it('renders CreateSla component when service loaded', async () => {
    const wrapper = shallowMount(CreateSla)
    await flushPromises()
    expect(wrapper.findComponent({ name: 'CreateSla' }).exists()).toBe(true)
  })

  it('navigates to 404 on API error', async () => {
    mockGetServiceCatalogApi.mockRejectedValueOnce(new Error('Not found'))
    shallowMount(CreateSla)
    await flushPromises()
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('sets parentService with fetched data', async () => {
    const wrapper = shallowMount(CreateSla)
    await flushPromises()
    expect(wrapper.vm.$.setupState.parentService.id).toBe(7)
  })
})
