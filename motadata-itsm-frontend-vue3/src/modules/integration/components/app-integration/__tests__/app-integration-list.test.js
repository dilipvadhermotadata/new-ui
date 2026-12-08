import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('../../../integration-api', () => ({
  getAppIntegrationsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteAppIntegrationApi: vi.fn().mockResolvedValue({}),
  updateAppIntegrationApi: vi.fn().mockResolvedValue({ id: 1 }),
  createAppIntegrationApi: vi.fn().mockResolvedValue({ id: 2 }),
}))
vi.mock('../app-integration-form.vue', () => ({
  default: { name: 'AppIntegrationForm', template: '<div />' },
}))

import AppIntegrationList from '../app-integration-list.vue'
import {
  getAppIntegrationsApi,
  deleteAppIntegrationApi,
  updateAppIntegrationApi,
  createAppIntegrationApi,
} from '../../../integration-api'

describe('AppIntegrationList', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('renders without errors', () => {
    expect(shallowMount(AppIntegrationList).exists()).toBe(true)
  })

  it('has correct table columns', () => {
    const cols = shallowMount(AppIntegrationList).vm.$.setupState.tableColumns
    expect(cols.map((c) => c.key)).toContain('name')
    expect(cols.map((c) => c.key)).toContain('actions')
  })

  it('getIntegrations calls getAppIntegrationsApi', async () => {
    const wrapper = shallowMount(AppIntegrationList)
    await wrapper.vm.$.setupState.getIntegrations(10, 0)
    expect(getAppIntegrationsApi).toHaveBeenCalledWith({}, 10, 0)
  })

  it('deleteIntegration calls deleteAppIntegrationApi', async () => {
    const wrapper = shallowMount(AppIntegrationList)
    await wrapper.vm.$.setupState.deleteIntegration({ id: 3 })
    expect(deleteAppIntegrationApi).toHaveBeenCalledWith(3)
  })

  it('updateIntegration calls updateAppIntegrationApi', async () => {
    const wrapper = shallowMount(AppIntegrationList)
    await wrapper.vm.$.setupState.updateIntegration({ id: 1 })
    expect(updateAppIntegrationApi).toHaveBeenCalledWith({ id: 1 })
  })

  it('addIntegration calls createAppIntegrationApi', async () => {
    const wrapper = shallowMount(AppIntegrationList)
    await wrapper.vm.$.setupState.addIntegration({ name: 'new' })
    expect(createAppIntegrationApi).toHaveBeenCalledWith({ name: 'new' })
  })
})
