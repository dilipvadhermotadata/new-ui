import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockPush = vi.fn()
const mockReplace = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: vi.fn() }),
  useRoute: () => ({ params: { id: '6' }, query: {}, meta: {}, name: '' }),
  onBeforeRouteLeave: vi.fn(),
}))

vi.mock('@constants', () => ({
  default: { SERVICE_CATALOG: 'service_catalog' },
}))

const mockGetServiceCatalogApi = vi.fn().mockResolvedValue({ id: 6, name: 'Service' })
vi.mock('../../service-catalog-api', () => ({
  getServiceCatalogApi: (...args) => mockGetServiceCatalogApi(...args),
}))

vi.mock('@modules/change-model/views/create.vue', () => ({
  default: { name: 'CreateChangeModel', template: '<div class="create-change-model" />' },
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import CreateRequestModel from '../create-request-model.vue'

describe('CreateRequestModel view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetServiceCatalogApi.mockResolvedValue({ id: 6, name: 'Service' })
  })

  it('renders without errors', async () => {
    const wrapper = shallowMount(CreateRequestModel)
    await flushPromises()
    expect(wrapper.exists()).toBe(true)
  })

  it('calls getServiceCatalogApi with route param id', async () => {
    shallowMount(CreateRequestModel)
    await flushPromises()
    expect(mockGetServiceCatalogApi).toHaveBeenCalledWith('6')
  })

  it('renders CreateChangeModel component when service loaded', async () => {
    const wrapper = shallowMount(CreateRequestModel)
    await flushPromises()
    expect(wrapper.findComponent({ name: 'CreateChangeModel' }).exists()).toBe(true)
  })

  it('navigates to 404 on API error', async () => {
    mockGetServiceCatalogApi.mockRejectedValueOnce(new Error('Not found'))
    shallowMount(CreateRequestModel)
    await flushPromises()
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('sets parentService with fetched data', async () => {
    const wrapper = shallowMount(CreateRequestModel)
    await flushPromises()
    expect(wrapper.vm.$.setupState.parentService.id).toBe(6)
  })
})
