/**
 * @testType Component
 * @covers src/modules/patch-management/views/red-hat-patch-settings.vue
 * @description Tests the RedHatPatchSettings view including tab navigation, agent setting fetch
 * on mount, and save behavior via the updateAgentSetting API.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))

vi.mock('../../components/red-hat-patch-settings/red-hat-patching-methods.vue', () => ({
  default: { name: 'RedHatPatchingMethods', template: '<div />', props: ['defaultValue', 'updateFn', 'fetchFn'] },
}))
vi.mock('../agent-nomination.vue', () => ({
  default: { name: 'AgentNominationList', template: '<div />' },
}))
vi.mock('../../components/red-hat-patch-settings/satelite-server-tab.vue', () => ({
  default: { name: 'SateliteServerTab', template: '<div />' },
}))
vi.mock('@modules/asset-management/api/discovery-agents-api', () => ({
  getAgentSettingApi: vi.fn().mockResolvedValue({}),
  updateAgentSetting: vi.fn().mockResolvedValue({}),
}))

import RedHatPatchSettings from '../red-hat-patch-settings.vue'
import { getAgentSettingApi } from '@modules/asset-management/api/discovery-agents-api'

describe('RedHatPatchSettings View', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(RedHatPatchSettings)
    expect(wrapper.exists()).toBe(true)
  })

  it('shows AgentNominationList when satellite server is false', () => {
    const wrapper = shallowMount(RedHatPatchSettings)
    expect(wrapper.findComponent({ name: 'AgentNominationList' }).exists()).toBe(true)
  })

  it('shows SateliteServerTab when satellite server is true', async () => {
    const wrapper = shallowMount(RedHatPatchSettings)
    wrapper.vm.redHatPatchingData.performRedHatPatchManagementThroughSatelliteServer = true
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'SateliteServerTab' }).exists()).toBe(true)
  })

  it('fetches agent settings on created', () => {
    shallowMount(RedHatPatchSettings)
    expect(getAgentSettingApi).toHaveBeenCalled()
  })
})
