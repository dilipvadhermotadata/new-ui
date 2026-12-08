import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('vue-router', () => ({
  useRoute: vi.fn(() => ({
    params: { id: '42' },
  })),
  useRouter: vi.fn(() => ({
    replace: vi.fn(),
  })),
}))
vi.mock('@constants', () => ({
  default: {
    SERVICE_CATALOG: 'service_catalog',
  },
}))
vi.mock('@modules/advanced-workflow/views/create.vue', () => ({
  default: {
    name: 'CreateWorkflow',
    template: '<div class="mock-create-workflow" />',
    props: ['parentId', 'moduleName'],
  },
}))
vi.mock('../../service-catalog-api', () => ({
  getServiceCatalogApi: vi.fn(() =>
    Promise.resolve({ id: 42, name: 'Test Service' })
  ),
}))

import CreateServiceCatalogWorkflow from '../create-workflow.vue'
import { getServiceCatalogApi } from '../../service-catalog-api'
import { useRouter } from 'vue-router'

describe('CreateServiceCatalogWorkflow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    getServiceCatalogApi.mockResolvedValue({ id: 42, name: 'Test Service' })
  })

  it('renders FlotoContentLoader', () => {
    const wrapper = shallowMount(CreateServiceCatalogWorkflow, {
      global: {
        stubs: {
          FlotoContentLoader: {
            template: '<div class="mock-loader"><slot /></div>',
            props: ['loading'],
          },
          CreateWorkflow: {
            template: '<div class="mock-create-wf" />',
            props: ['parentId', 'moduleName'],
          },
        },
      },
    })
    expect(wrapper.find('.mock-loader').exists()).toBe(true)
  })

  it('calls getServiceCatalogApi with route param id', () => {
    shallowMount(CreateServiceCatalogWorkflow, {
      global: {
        stubs: {
          FlotoContentLoader: { template: '<div><slot /></div>', props: ['loading'] },
          CreateWorkflow: { template: '<div />', props: ['parentId', 'moduleName'] },
        },
      },
    })
    expect(getServiceCatalogApi).toHaveBeenCalledWith('42')
  })

  it('sets parentService and loading=false on success', async () => {
    const wrapper = shallowMount(CreateServiceCatalogWorkflow, {
      global: {
        stubs: {
          FlotoContentLoader: { template: '<div><slot /></div>', props: ['loading'] },
          CreateWorkflow: { template: '<div class="mock-create-wf" />', props: ['parentId', 'moduleName'] },
        },
      },
    })
    await nextTick()
    await nextTick()
    expect(wrapper.vm.loading).toBe(false)
    expect(wrapper.vm.parentService.id).toBe(42)
  })

  it('redirects to 404 on API error', async () => {
    const replaceFn = vi.fn()
    useRouter.mockReturnValue({ replace: replaceFn })
    getServiceCatalogApi.mockRejectedValue(new Error('Not found'))

    shallowMount(CreateServiceCatalogWorkflow, {
      global: {
        stubs: {
          FlotoContentLoader: { template: '<div><slot /></div>', props: ['loading'] },
          CreateWorkflow: { template: '<div />', props: ['parentId', 'moduleName'] },
        },
      },
    })
    await nextTick()
    await nextTick()
    expect(replaceFn).toHaveBeenCalledWith({ name: '404' })
  })

  it('renders CreateWorkflow once parentService is loaded', async () => {
    const wrapper = shallowMount(CreateServiceCatalogWorkflow, {
      global: {
        stubs: {
          FlotoContentLoader: { template: '<div><slot /></div>', props: ['loading'] },
          CreateWorkflow: { template: '<div class="mock-create-wf" />', props: ['parentId', 'moduleName'] },
        },
      },
    })
    await nextTick()
    await nextTick()
    expect(wrapper.find('.mock-create-wf').exists()).toBe(true)
  })
})
