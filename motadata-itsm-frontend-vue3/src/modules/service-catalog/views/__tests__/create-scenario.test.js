import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockPush = vi.fn()
const mockReplace = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: vi.fn() }),
  useRoute: () => ({ params: { id: '3' }, query: {}, meta: {}, name: '' }),
  onBeforeRouteLeave: vi.fn(),
}))

vi.mock('@constants', () => ({
  default: { SERVICE_CATALOG: 'service_catalog' },
}))

const mockGetServiceCatalogApi = vi.fn().mockResolvedValue({ id: 3, name: 'Service' })
vi.mock('../../service-catalog-api', () => ({
  getServiceCatalogApi: (...args) => mockGetServiceCatalogApi(...args),
}))

vi.mock('@modules/scenario/views/create.vue', () => ({
  default: { name: 'CreateScenario', template: '<div class="create-scenario" />' },
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import CreateScenario from '../create-scenario.vue'

describe('CreateScenario view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetServiceCatalogApi.mockResolvedValue({ id: 3, name: 'Service' })
  })

  it('renders without errors', async () => {
    const wrapper = shallowMount(CreateScenario)
    await flushPromises()
    expect(wrapper.exists()).toBe(true)
  })

  it('calls getServiceCatalogApi with route param id', async () => {
    shallowMount(CreateScenario)
    await flushPromises()
    expect(mockGetServiceCatalogApi).toHaveBeenCalledWith('3')
  })

  it('renders CreateScenario component when service loaded', async () => {
    const wrapper = shallowMount(CreateScenario)
    await flushPromises()
    expect(wrapper.findComponent({ name: 'CreateScenario' }).exists()).toBe(true)
  })

  it('navigates to 404 on API error', async () => {
    mockGetServiceCatalogApi.mockRejectedValueOnce(new Error('Not found'))
    shallowMount(CreateScenario)
    await flushPromises()
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('sets parentService with fetched data', async () => {
    const wrapper = shallowMount(CreateScenario)
    await flushPromises()
    expect(wrapper.vm.$.setupState.parentService.id).toBe(3)
  })
})
