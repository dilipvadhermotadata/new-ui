import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const {
  getWorklogRuleApi,
  getWorklogRuleSupportedDataApi,
  updateWorklogRulesApi,
  getModuleRoute,
} = vi.hoisted(() => ({
  getWorklogRuleApi: vi.fn().mockResolvedValue({ id: 1, item: 'public' }),
  getWorklogRuleSupportedDataApi: vi.fn().mockResolvedValue({
    Visibility: [
      { paramName: 'public', name: 'Public' },
      { paramName: 'private', name: 'Private' },
    ],
  }),
  updateWorklogRulesApi: vi.fn().mockResolvedValue({ id: 1, item: 'private' }),
  getModuleRoute: vi.fn((mod) => ({ name: mod })),
}))

vi.mock('../../custom-rules-api', () => ({
  getWorklogRuleApi,
  getWorklogRuleSupportedDataApi,
  updateWorklogRulesApi,
}))

vi.mock('@/composables/useModules', () => ({
  useModules: () => ({ getModuleRoute }),
}))

const { fetchCustomRules } = vi.hoisted(() => ({
  fetchCustomRules: vi.fn().mockResolvedValue(undefined),
}))

vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesMethods: () => ({ fetchCustomRules }),
}))

import WorklogRule from '../worklog-rule.vue'

const mountComponent = (props = {}) =>
  shallowMount(WorklogRule, {
    props: { moduleName: 'request', ...props },
  })

describe('components/worklog-rule.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('on mount calls supportedData with the literal "worklog" key', async () => {
    mountComponent()
    await flushPromises()
    expect(getWorklogRuleSupportedDataApi).toHaveBeenCalledWith('request', 'worklog')
  })

  it('on mount calls getWorklogRuleApi with parentId', async () => {
    mountComponent({ parentId: 7 })
    await flushPromises()
    expect(getWorklogRuleApi).toHaveBeenCalledWith('request', 7)
  })

  it('seeds data from getWorklogRuleApi response', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.vm.$.setupState.data).toEqual({ id: 1, item: 'public' })
  })

  it('clears loading after both supportedData and rule load', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.vm.$.setupState.loading).toBe(false)
  })

  it('toggle replaces data.item with the supplied paramName (radio-style)', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const ss = wrapper.vm.$.setupState
    ss.data = { item: 'public' }
    ss.toggle('private')
    expect(ss.data.item).toBe('private')
  })

  it('updateRules calls updateWorklogRulesApi with current data and toggles processing', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const ss = wrapper.vm.$.setupState
    ss.data = { item: 'team' }
    ss.updateRules()
    expect(ss.processing).toBe(true)
    expect(updateWorklogRulesApi).toHaveBeenCalledWith('request', { item: 'team' })
    await flushPromises()
    expect(ss.processing).toBe(false)
  })

  it('updateRules updates data with the API response', async () => {
    updateWorklogRulesApi.mockResolvedValueOnce({ id: 9, item: 'manager' })
    const wrapper = mountComponent()
    await flushPromises()
    const ss = wrapper.vm.$.setupState
    ss.data = { item: 'team' }
    ss.updateRules()
    await flushPromises()
    expect(ss.data).toEqual({ id: 9, item: 'manager' })
  })

  it('updateRules clears processing even on rejection', async () => {
    const swallow = () => {}
    process.on('unhandledRejection', swallow)
    try {
      updateWorklogRulesApi.mockRejectedValueOnce(new Error('fail'))
      const wrapper = mountComponent()
      await flushPromises()
      const ss = wrapper.vm.$.setupState
      ss.data = { item: 'x' }
      ss.updateRules()
      await flushPromises()
      await flushPromises()
      expect(ss.processing).toBe(false)
    } finally {
      process.off('unhandledRejection', swallow)
    }
  })

  it('updateRules force-refreshes the custom-rules store cache after save', async () => {
    // Worklog access is cached in the store with no socket invalidation.
    const wrapper = mountComponent()
    await flushPromises()
    const ss = wrapper.vm.$.setupState
    ss.data = { item: 'team' }
    ss.updateRules()
    await flushPromises()
    expect(fetchCustomRules).toHaveBeenCalledWith('request', { force: true })
  })

  it('does not refresh the cache when the save API rejects', async () => {
    const swallow = () => {}
    process.on('unhandledRejection', swallow)
    try {
      updateWorklogRulesApi.mockRejectedValueOnce(new Error('fail'))
      const wrapper = mountComponent()
      await flushPromises()
      const ss = wrapper.vm.$.setupState
      ss.data = { item: 'x' }
      ss.updateRules()
      await flushPromises()
      await flushPromises()
      expect(fetchCustomRules).not.toHaveBeenCalled()
    } finally {
      process.off('unhandledRejection', swallow)
    }
  })
})
