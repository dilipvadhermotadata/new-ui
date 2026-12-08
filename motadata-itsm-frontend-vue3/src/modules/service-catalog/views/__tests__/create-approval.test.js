import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockPush = vi.fn()
const mockReplace = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: vi.fn() }),
  useRoute: () => ({ params: { id: '10' }, query: {}, meta: {}, name: '' }),
  onBeforeRouteLeave: vi.fn(),
}))

vi.mock('@constants', () => ({
  default: { SERVICE_CATALOG: 'service_catalog' },
}))

const mockGetServiceCatalogApi = vi.fn().mockResolvedValue({ id: 10, name: 'Service' })
vi.mock('../../service-catalog-api', () => ({
  getServiceCatalogApi: (...args) => mockGetServiceCatalogApi(...args),
}))

vi.mock('@modules/approval/views/create.vue', () => ({
  default: { name: 'CreateApproval', template: '<div class="create-approval" />' },
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import CreateApproval from '../create-approval.vue'

describe('CreateApproval view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetServiceCatalogApi.mockResolvedValue({ id: 10, name: 'Service' })
  })

  it('renders without errors', async () => {
    const wrapper = shallowMount(CreateApproval)
    await flushPromises()
    expect(wrapper.exists()).toBe(true)
  })

  it('calls getServiceCatalogApi with route param id', async () => {
    shallowMount(CreateApproval)
    await flushPromises()
    expect(mockGetServiceCatalogApi).toHaveBeenCalledWith('10')
  })

  it('renders CreateApproval component when service loaded', async () => {
    const wrapper = shallowMount(CreateApproval)
    await flushPromises()
    expect(wrapper.findComponent({ name: 'CreateApproval' }).exists()).toBe(true)
  })

  it('navigates to 404 on API error', async () => {
    mockGetServiceCatalogApi.mockRejectedValueOnce(new Error('Not found'))
    shallowMount(CreateApproval)
    await flushPromises()
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('sets loading to false after data loads', async () => {
    const wrapper = shallowMount(CreateApproval)
    await flushPromises()
    expect(wrapper.vm.$.setupState.loading).toBe(false)
  })

  it('sets parentService with fetched data', async () => {
    const wrapper = shallowMount(CreateApproval)
    await flushPromises()
    expect(wrapper.vm.$.setupState.parentService.id).toBe(10)
  })
})
