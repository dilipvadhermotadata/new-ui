/**
 * @testType Component
 * @covers src/modules/patch-management/components/agent-nomination-form.vue
 * @description Tests rendering, prop binding, agent list fetching, and form field interactions for the AgentNominationForm component.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { bindingStubComponent, expectBound } from '@tests/helpers/binding-stub'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
    __t: (key) => key,
    __tc: (key) => key,
  }),
}))

vi.mock('../../api/agent-nomination-api', () => ({
  getAgentsApi: vi.fn().mockResolvedValue([
    { text: 'Agent-1', key: 1 },
    { text: 'Agent-2', key: 2 },
  ]),
}))

import AgentNominationForm from '../agent-nomination-form.vue'

describe('AgentNominationForm Component', () => {
  const defaultFormData = {
    endpointId: 1,
    nominationCategory: 'workstation',
    repoSyncStatus: 'success',
    lastSyncTime: 1640000000000,
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(AgentNominationForm, {
      props: { formData: defaultFormData },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('defines nominationCategoryOptions with 3 options', () => {
    const wrapper = shallowMount(AgentNominationForm, {
      props: { formData: defaultFormData },
    })
    expect(wrapper.vm.nominationCategoryOptions).toHaveLength(3)
  })

  it('defines repoSyncStatusOptions with 3 options', () => {
    const wrapper = shallowMount(AgentNominationForm, {
      props: { formData: defaultFormData },
    })
    expect(wrapper.vm.repoSyncStatusOptions).toHaveLength(3)
  })

  it('fetches agent options on created', async () => {
    const { getAgentsApi } = await import('../../api/agent-nomination-api')
    shallowMount(AgentNominationForm, {
      props: { formData: defaultFormData },
    })
    expect(getAgentsApi).toHaveBeenCalledWith('workstation')
  })

  describe('template binding keys', () => {
    const mountForBindings = () =>
      mount(AgentNominationForm, {
        props: { formData: { ...defaultFormData } },
        global: {
          stubs: {
            FlotoDropdownPicker: bindingStubComponent('FlotoDropdownPicker', ['modelValue']),
            FlotoDatePicker: bindingStubComponent('FlotoDatePicker', ['modelValue']),
          },
        },
      })

    it('binds formData.endpointId to first FlotoDropdownPicker', () => {
      const wrapper = mountForBindings()
      const pickers = wrapper.findAll('.stub-FlotoDropdownPicker')
      expect(pickers[0].attributes('data-model-value')).toBe('1')
    })

    it('binds formData.nominationCategory to second FlotoDropdownPicker', () => {
      const wrapper = mountForBindings()
      const pickers = wrapper.findAll('.stub-FlotoDropdownPicker')
      expect(pickers[1].attributes('data-model-value')).toBe('workstation')
    })

    it('binds formData.repoSyncStatus to third FlotoDropdownPicker', () => {
      const wrapper = mountForBindings()
      const pickers = wrapper.findAll('.stub-FlotoDropdownPicker')
      expect(pickers[2].attributes('data-model-value')).toBe('success')
    })

    it('binds formData.lastSyncTime to FlotoDatePicker', () => {
      expectBound(mountForBindings(), 'FlotoDatePicker', 'modelValue', 1640000000000)
    })
  })
})
