import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('../rest-integration-form.vue', () => ({
  default: { name: 'RestIntegrationForm', template: '<div />', props: ['formData', 'resetForm'] },
}))
vi.mock('@components/data-picker/proxy-server-picker.vue', () => ({
  default: { name: 'ProxyServerPicker', template: '<div />', props: ['modelValue'] },
}))
vi.mock('../../../integration-api', () => ({
  getIntegrationsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteIntegrationApi: vi.fn().mockResolvedValue({}),
  updateIntegrationApi: vi.fn().mockResolvedValue({}),
  createIntegrationApi: vi.fn().mockResolvedValue({}),
}))

import RestIntegrationList from '../rest-integration-list.vue'
import {
  getIntegrationsApi,
  deleteIntegrationApi,
  updateIntegrationApi,
  createIntegrationApi,
} from '../../../integration-api'

describe('RestIntegrationList', () => {
  beforeEach(() => { vi.clearAllMocks() })

  function createWrapper() {
    return shallowMount(RestIntegrationList)
  }

  it('renders without errors', () => {
    expect(createWrapper().exists()).toBe(true)
  })

  it('has correct table column keys', () => {
    const cols = createWrapper().vm.$.setupState.tableColumns
    expect(cols.map((c) => c.key)).toEqual(['name', 'description', 'proxyConfigId', 'enabled', 'actions'])
  })

  it('defaultIntegration has accessLevel any_user', () => {
    const def = createWrapper().vm.$.setupState.defaultIntegration
    expect(def.accessLevel).toBe('any_user')
  })

  it('getIntegrations calls getIntegrationsApi with empty filter', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$.setupState.getIntegrations(10, 0)
    expect(getIntegrationsApi).toHaveBeenCalledWith({}, 10, 0)
  })

  it('deleteIntegration calls deleteIntegrationApi with item id', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$.setupState.deleteIntegration({ id: 42 })
    expect(deleteIntegrationApi).toHaveBeenCalledWith(42)
  })

  it('updateIntegration calls updateIntegrationApi with data', async () => {
    const wrapper = createWrapper()
    const data = { id: 1, name: 'REST', enabled: true }
    await wrapper.vm.$.setupState.updateIntegration(data)
    expect(updateIntegrationApi).toHaveBeenCalledWith(data)
  })

  it('addIntegration adds enabled:true and calls createIntegrationApi', async () => {
    const wrapper = createWrapper()
    await wrapper.vm.$.setupState.addIntegration({ name: 'new' })
    expect(createIntegrationApi).toHaveBeenCalledWith({ name: 'new', enabled: true })
  })
})
