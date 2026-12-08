import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('../../../api-integration-api', () => ({
  getApiIntegrationApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteApiIntegrationApi: vi.fn().mockResolvedValue({}),
  updateApiIntegrationApi: vi.fn().mockResolvedValue({ id: 1 }),
  createApiIntegrationApi: vi.fn().mockResolvedValue({ id: 2 }),
}))
vi.mock('../api-integration-form.vue', () => ({
  default: { name: 'ApiIntegrationForm', template: '<div />' },
}))

import ApiIntegrationList from '../api-integration-list.vue'
import {
  getApiIntegrationApi,
  deleteApiIntegrationApi,
  updateApiIntegrationApi,
  createApiIntegrationApi,
} from '../../../api-integration-api'

describe('ApiIntegrationList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  function createWrapper() {
    return shallowMount(ApiIntegrationList)
  }

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('initializes searchTerm as empty string', () => {
    expect(createWrapper().vm.$.setupState.searchTerm).toBe('')
  })

  it('has correct table columns', () => {
    const cols = createWrapper().vm.$.setupState.tableColumns
    expect(cols.map((c) => c.key)).toEqual(['name', 'userId', 'description', 'enabled', 'actions'])
  })

  it('getApiIntegration calls API with current searchTerm', async () => {
    const wrapper = createWrapper()
    wrapper.vm.$.setupState.searchTerm = 'query'
    await wrapper.vm.$.setupState.getApiIntegration(10, 0)
    expect(getApiIntegrationApi).toHaveBeenCalledWith({ name: 'query' }, 10, 0)
  })

  it('deleteApiIntegration calls API with id', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$.setupState.deleteApiIntegration({ id: 5 })
    expect(deleteApiIntegrationApi).toHaveBeenCalledWith(5)
  })

  it('updateApiIntegration calls API and returns data', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$.setupState.updateApiIntegration({ id: 1, name: 'updated' })
    expect(updateApiIntegrationApi).toHaveBeenCalledWith({ id: 1, name: 'updated' })
  })

  it('createApiIntegration adds disabled:false to request', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$.setupState.createApiIntegration({ name: 'new' })
    expect(createApiIntegrationApi).toHaveBeenCalledWith(
      expect.objectContaining({ disabled: false })
    )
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
      const wrapper = shallowMount(ApiIntegrationList, {
        global: { stubs: { FlotoCrudContainer: crudStub } },
      })
      await wrapper.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'zendesk')
      expect(wrapper.vm.$.setupState.searchTerm).toBe('zendesk')
      await wrapper.vm.$.setupState.getApiIntegration(10, 0)
      const { getApiIntegrationApi } = await import('../../../api-integration-api')
      expect(getApiIntegrationApi).toHaveBeenLastCalledWith({ name: 'zendesk' }, 10, 0)
    })
  })
})
