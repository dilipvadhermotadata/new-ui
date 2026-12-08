import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))

vi.mock('@constants', () => ({
  default: { REQUEST: 'request' },
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: vi.fn(() => ({
    availableModules: { value: ['request'] },
  })),
}))

vi.mock('../../it-infrastructure-api', () => ({
  getIncomingRuleEmailConfigApi: vi.fn().mockResolvedValue({
    qualifications: [{ id: 1, text: 'Status' }],
    actions: [{ id: 2, text: 'Assign' }],
  }),
  getIncomingEmailRulesApi: vi.fn().mockResolvedValue({
    incomingEmailRules: [],
  }),
  updateIncomingEmailRulesApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('../incoming-email-rules/incoming-email-rules-input.vue', () => ({
  default: {
    name: 'IncomingEmailRulesInput',
    template: '<div />',
    props: ['modelValue', 'qualificationOptions', 'actionOptions', 'moduleName'],
    emits: ['update:modelValue'],
  },
}))

import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import {
  getIncomingRuleEmailConfigApi,
  getIncomingEmailRulesApi,
  updateIncomingEmailRulesApi,
} from '../../it-infrastructure-api'
import IncomingEmailRulesConfigDrawer from '../incoming-email-rules-config-drawer.vue'

describe('IncomingEmailRulesConfigDrawer', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(IncomingEmailRulesConfigDrawer)
    expect(wrapper.exists()).toBe(true)
  })

  it('trigger() opens the drawer', () => {
    const wrapper = shallowMount(IncomingEmailRulesConfigDrawer)
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    wrapper.vm.trigger()
    expect(wrapper.vm.isDrawerOpen).toBe(true)
  })

  it('fetchData() calls both API functions with the request module', async () => {
    const wrapper = shallowMount(IncomingEmailRulesConfigDrawer)
    await wrapper.vm.fetchData()
    expect(getIncomingRuleEmailConfigApi).toHaveBeenCalledWith('request')
    expect(getIncomingEmailRulesApi).toHaveBeenCalledWith('request')
  })

  it('handleSubmit() calls updateIncomingEmailRulesApi and closes drawer on success', async () => {
    const wrapper = shallowMount(IncomingEmailRulesConfigDrawer)
    wrapper.vm.isDrawerOpen = true
    await wrapper.vm.handleSubmit()
    expect(updateIncomingEmailRulesApi).toHaveBeenCalledWith('request', wrapper.vm.formData)
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('cancelAction() resets formData and closes drawer', () => {
    const wrapper = shallowMount(IncomingEmailRulesConfigDrawer)
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.formData = { incomingEmailRules: [{ id: 1 }] }
    wrapper.vm.cancelAction()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    expect(wrapper.vm.formData).toEqual({ incomingEmailRules: [] })
  })
})
