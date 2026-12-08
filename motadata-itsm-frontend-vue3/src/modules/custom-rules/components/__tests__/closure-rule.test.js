import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const {
  closureRulesApi,
  closureRuleSupportedDataApi,
  updateClosureRulesApi,
  updateNoteRulesApi,
  updateDialogRulesApi,
  requiredNoteRulesApi,
  dialogRulesApi,
  getModuleRoute,
} = vi.hoisted(() => ({
  closureRulesApi: vi.fn().mockResolvedValue({ id: 1, parentId: 5, items: ['statusId'] }),
  closureRuleSupportedDataApi: vi.fn().mockResolvedValue({
    Group1: [{ paramName: 'statusId', name: 'Status' }],
  }),
  updateClosureRulesApi: vi.fn().mockResolvedValue({ id: 1, parentId: 5, items: ['statusId'] }),
  updateNoteRulesApi: vi.fn().mockResolvedValue({ id: 2, items: [] }),
  updateDialogRulesApi: vi.fn().mockResolvedValue({ id: 3, items: [] }),
  requiredNoteRulesApi: vi.fn().mockResolvedValue({ id: 2, parentId: 5, items: [], ruleInfo: {} }),
  dialogRulesApi: vi.fn().mockResolvedValue({ id: 3, parentId: 5, items: [], ruleInfo: {} }),
  getModuleRoute: vi.fn((mod) => ({ name: mod })),
}))

vi.mock('../../custom-rules-api', () => ({
  closureRulesApi,
  closureRuleSupportedDataApi,
  updateClosureRulesApi,
  updateNoteRulesApi,
  updateDialogRulesApi,
}))

vi.mock('@state/custom-rules', () => ({
  requiredNoteRulesApi,
  dialogRulesApi,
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

import ClosureRule from '../closure-rule.vue'

const mountComponent = (props = {}) =>
  shallowMount(ClosureRule, {
    props: { status: 'resolve', moduleName: 'request', ...props },
  })

describe('components/closure-rule.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mountComponent().exists()).toBe(true)
  })

  it('on mount calls supportedData and the closure rules API for type=closure (default)', async () => {
    mountComponent()
    await flushPromises()
    expect(closureRuleSupportedDataApi).toHaveBeenCalledWith('request', 'resolve', undefined)
    expect(closureRulesApi).toHaveBeenCalledWith('request', 'resolve', undefined)
    expect(requiredNoteRulesApi).not.toHaveBeenCalled()
    expect(dialogRulesApi).not.toHaveBeenCalled()
  })

  it('on mount calls requiredNoteRulesApi when type=notes', async () => {
    mountComponent({ type: 'notes', status: 'notes' })
    await flushPromises()
    expect(requiredNoteRulesApi).toHaveBeenCalledWith('request', 'notes', undefined)
    expect(closureRulesApi).not.toHaveBeenCalled()
  })

  it('on mount calls dialogRulesApi when type=dialog', async () => {
    mountComponent({ type: 'dialog', status: 'dialog' })
    await flushPromises()
    expect(dialogRulesApi).toHaveBeenCalledWith('request', 'dialog', undefined)
    expect(closureRulesApi).not.toHaveBeenCalled()
  })

  it('passes parentId through to all APIs', async () => {
    mountComponent({ parentId: 99 })
    await flushPromises()
    expect(closureRuleSupportedDataApi).toHaveBeenCalledWith('request', 'resolve', 99)
    expect(closureRulesApi).toHaveBeenCalledWith('request', 'resolve', 99)
  })

  it('clears loading after both supportedData and rules resolve', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    expect(wrapper.vm.$.setupState.loading).toBe(false)
  })

  it('toggle adds an unselected paramName to items', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const ss = wrapper.vm.$.setupState
    ss.data = { items: ['x'], ruleInfo: {} }
    ss.toggle('y')
    expect(ss.data.items).toEqual(['x', 'y'])
  })

  it('toggle removes a selected paramName from items', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const ss = wrapper.vm.$.setupState
    ss.data = { items: ['x', 'y'], ruleInfo: {} }
    ss.toggle('x')
    expect(ss.data.items).toEqual(['y'])
  })

  it('updateRules dispatches to updateClosureRulesApi for type=closure', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const ss = wrapper.vm.$.setupState
    ss.data = { items: ['statusId'], ruleInfo: {} }
    await ss.updateRules()
    await flushPromises()
    expect(updateClosureRulesApi).toHaveBeenCalledWith(
      'request',
      expect.objectContaining({ items: ['statusId'], parentId: undefined })
    )
  })

  it('updateRules dispatches to updateNoteRulesApi for type=notes', async () => {
    const wrapper = mountComponent({ type: 'notes', status: 'notes' })
    await flushPromises()
    const ss = wrapper.vm.$.setupState
    await ss.updateRules()
    await flushPromises()
    expect(updateNoteRulesApi).toHaveBeenCalledTimes(1)
    expect(updateClosureRulesApi).not.toHaveBeenCalled()
  })

  it('updateRules dispatches to updateDialogRulesApi for type=dialog', async () => {
    const wrapper = mountComponent({ type: 'dialog', status: 'dialog' })
    await flushPromises()
    const ss = wrapper.vm.$.setupState
    await ss.updateRules()
    await flushPromises()
    expect(updateDialogRulesApi).toHaveBeenCalledTimes(1)
    expect(updateClosureRulesApi).not.toHaveBeenCalled()
  })

  it('updateRules toggles processing during the call and clears it on completion', async () => {
    const wrapper = mountComponent()
    await flushPromises()
    const ss = wrapper.vm.$.setupState
    ss.data = { items: [], ruleInfo: {} }
    ss.updateRules()
    expect(ss.processing).toBe(true)
    await flushPromises()
    expect(ss.processing).toBe(false)
  })

  it('updateRules clears processing even on rejection', async () => {
    const swallow = () => {}
    process.on('unhandledRejection', swallow)
    try {
      updateClosureRulesApi.mockRejectedValueOnce(new Error('fail'))
      const wrapper = mountComponent()
      await flushPromises()
      const ss = wrapper.vm.$.setupState
      ss.data = { items: [], ruleInfo: {} }
      ss.updateRules()
      await flushPromises()
      await flushPromises()
      expect(ss.processing).toBe(false)
    } finally {
      process.off('unhandledRejection', swallow)
    }
  })

  describe('store cache refresh after mutation', () => {
    // Note/dialog rules are cached in the store and have no socket invalidation;
    // closure rules are not cached, so only notes/dialog should refresh.
    it('force-refreshes the cache after a notes save', async () => {
      const wrapper = mountComponent({ type: 'notes', status: 'notes' })
      await flushPromises()
      await wrapper.vm.$.setupState.updateRules()
      await flushPromises()
      expect(fetchCustomRules).toHaveBeenCalledWith('request', { force: true })
    })

    it('force-refreshes the cache after a dialog save', async () => {
      const wrapper = mountComponent({ type: 'dialog', status: 'dialog' })
      await flushPromises()
      await wrapper.vm.$.setupState.updateRules()
      await flushPromises()
      expect(fetchCustomRules).toHaveBeenCalledWith('request', { force: true })
    })

    it('does NOT refresh the cache after a closure save (closure rules are not cached)', async () => {
      const wrapper = mountComponent()
      await flushPromises()
      wrapper.vm.$.setupState.data = { items: ['statusId'], ruleInfo: {} }
      await wrapper.vm.$.setupState.updateRules()
      await flushPromises()
      expect(fetchCustomRules).not.toHaveBeenCalled()
    })
  })
})
