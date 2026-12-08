import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('../webhook-endpoint-form.vue', () => ({
  default: { name: 'WebhookEndpointForm', template: '<div />', props: ['formData'] },
}))
vi.mock('../../../webhook-endpointa-api', () => ({
  searchWebhookEndpointApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteWebhookEndpointApi: vi.fn().mockResolvedValue({}),
  updateWebhookEndpointApi: vi.fn().mockResolvedValue({}),
  createWebhookEndpointApi: vi.fn().mockResolvedValue({}),
}))

import WebhookEndpointsList from '../webhook-endpoints-list.vue'
import {
  searchWebhookEndpointApi,
  deleteWebhookEndpointApi,
  updateWebhookEndpointApi,
  createWebhookEndpointApi,
} from '../../../webhook-endpointa-api'

describe('WebhookEndpointsList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  const crudContainerStub = {
    name: 'FlotoCrudContainer',
    template: '<div><slot /></div>',
    setup() {
      return { refresh: vi.fn() }
    },
  }

  function createWrapper() {
    return shallowMount(WebhookEndpointsList, {
      global: { stubs: { FlotoCrudContainer: crudContainerStub } },
    })
  }

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('has correct table column keys', () => {
    const cols = createWrapper().vm.$.setupState.tableColumns
    expect(cols.map((c) => c.key)).toEqual(['name', 'description', 'enabled', 'actions'])
  })

  it('defaultData has enabled true', () => {
    const def = createWrapper().vm.$.setupState.defaultData
    expect(def.enabled).toBe(true)
  })

  it('searchTerm initializes as empty string', () => {
    expect(createWrapper().vm.$.setupState.searchTerm).toBe('')
  })

  it('getWebhookEndpoints calls searchWebhookEndpointApi with searchTerm', async () => {
    const wrapper = createWrapper()
    wrapper.vm.$.setupState.searchTerm = 'hook'
    await wrapper.vm.$.setupState.getWebhookEndpoints(10, 0)
    expect(searchWebhookEndpointApi).toHaveBeenCalledWith({ name: 'hook' }, 10, 0)
  })

  it('deleteWebhookEndpoint calls deleteWebhookEndpointApi with item id', () => {
    const wrapper = createWrapper()
    wrapper.vm.$.setupState.deleteWebhookEndpoint({ id: 5 })
    expect(deleteWebhookEndpointApi).toHaveBeenCalledWith(5)
  })

  it('updateWebhookEndpoint calls updateWebhookEndpointApi with data', () => {
    const wrapper = createWrapper()
    const data = { id: 2, name: 'Updated' }
    wrapper.vm.$.setupState.updateWebhookEndpoint(data)
    expect(updateWebhookEndpointApi).toHaveBeenCalledWith(data)
  })

  it('addWebhookEndpoint calls createWebhookEndpointApi', () => {
    const wrapper = createWrapper()
    const data = { name: 'New Hook', enabled: true }
    wrapper.vm.$.setupState.addWebhookEndpoint(data)
    expect(createWebhookEndpointApi).toHaveBeenCalledWith(data)
  })
  describe('v-model bindings', () => {
    // MInput lives in FlotoCrudContainer's #add-controls slot; the global stub
    // renders no slots, so override it locally to expose the search box.
    const crudStub = {
      name: 'FlotoCrudContainer',
      template:
        '<div><slot name="add-controls" :create="() => {}" :refreshList="() => {}" /></div>',
    }

    it('MInput: update:modelValue writes searchTerm into the fetch payload', async () => {
      const wrapper = shallowMount(WebhookEndpointsList, {
        global: { stubs: { FlotoCrudContainer: crudStub } },
      })
      await wrapper.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'deploy')
      expect(wrapper.vm.$.setupState.searchTerm).toBe('deploy')
      await wrapper.vm.$.setupState.getWebhookEndpoints(10, 0)
      const { searchWebhookEndpointApi } = await import('../../../webhook-endpointa-api')
      expect(searchWebhookEndpointApi).toHaveBeenLastCalledWith({ name: 'deploy' }, 10, 0)
    })
  })
})
