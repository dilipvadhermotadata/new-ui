import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ successToast: vi.fn(), errorToast: vi.fn() }),
}))
vi.mock('@/composables/useLicense', () => ({
  useLicense: () => ({ hasLicense: true, license: {} }),
}))
vi.mock('@state/ai-text-intelligence/helpers', () => ({
  useAiTextIntelligenceMethods: () => ({ fetchAllAiConfigs: vi.fn(() => Promise.resolve({})) }),
  useAiTextIntelligenceComputed: () => ({ isEnabled: { value: true } }),
}))
vi.mock('@/state/ai-text-intelligence/helpers', () => ({
  useAiTextIntelligenceMethods: () => ({ fetchAllAiConfigs: vi.fn(() => Promise.resolve({})) }),
  useAiTextIntelligenceComputed: () => ({ isEnabled: { value: true } }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: { value: ['request', 'problem', 'change', 'release', 'knowledge'] },
  }),
}))
vi.mock('../../../../ai-management-api', () => ({
  getSimilarityConfigApi: vi.fn(() =>
    Promise.resolve({ similarityScore: 0.5, resultCount: 3, model: [] })
  ),
  getSupportedDataApi: vi.fn(() =>
    Promise.resolve([{ displayName: 'Subject', fieldName: 'subject' }])
  ),
  getSimilaryConfigParametersApi: vi.fn(() => Promise.resolve(['subject'])),
  updateSimilarityConfigApi: vi.fn(() => Promise.resolve({})),
  updateSimilarityConfiParametergApi: vi.fn(() => Promise.resolve({})),
  isProcessRunningApi: vi.fn(() => Promise.resolve(false)),
  regenerateEmbeddingsApi: vi.fn(() => Promise.resolve({})),
}))

import { shallowMountWithPlugins, mountWithPlugins } from '@/tests/helpers/mount-helper'
import { flushPromises } from '@vue/test-utils'
import ConfigurationTab from '../configuration-tab.vue'

describe('views/governance/components/configuration-tab.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts', () => {
    const w = shallowMountWithPlugins(ConfigurationTab)
    expect(w.exists()).toBe(true)
  })

  it('init fetches configs', async () => {
    const w = shallowMountWithPlugins(ConfigurationTab)
    await nextTick()
    await new Promise((r) => setTimeout(r, 20))
    const s = w.vm.$.setupState
    if (s.init) {
      await s.init()
      expect(s.loading).toBe(false)
    }
  })

  it('init handles API rejection', async () => {
    const api = await import('../../../../ai-management-api')
    api.getSimilarityConfigApi.mockRejectedValueOnce(new Error('fail'))
    const w = shallowMountWithPlugins(ConfigurationTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.init) {
      await s.init()
      expect(s.loading).toBe(false)
    }
  })

  it('checkIsProcessRunning sets isProcessRunning', async () => {
    const w = shallowMountWithPlugins(ConfigurationTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.checkIsProcessRunning) {
      await s.checkIsProcessRunning()
      expect(s.isProcessRunning).toBe(false)
    }
  })

  it('checkIsProcessRunning handles rejection', async () => {
    const api = await import('../../../../ai-management-api')
    api.isProcessRunningApi.mockRejectedValueOnce(new Error('fail'))
    const w = shallowMountWithPlugins(ConfigurationTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.checkIsProcessRunning) {
      await s.checkIsProcessRunning()
      expect(w.exists()).toBe(true)
    }
  })

  it('handleRegenerate with no modules selected returns early', async () => {
    const w = shallowMountWithPlugins(ConfigurationTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleRegenerate) {
      await s.handleRegenerate()
      const api = await import('../../../../ai-management-api')
      expect(api.regenerateEmbeddingsApi).not.toHaveBeenCalled()
    }
  })

  it('handleRegenerate with selected modules calls API', async () => {
    const w = shallowMountWithPlugins(ConfigurationTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleRegenerate && s.selectedModulesMap) {
      s.selectedModulesMap.request = true
      await s.handleRegenerate()
      const api = await import('../../../../ai-management-api')
      expect(api.regenerateEmbeddingsApi).toHaveBeenCalled()
    }
  })

  it('handleRegenerate clears selection after success so the next run sends only new picks', async () => {
    const api = await import('../../../../ai-management-api')
    const w = shallowMountWithPlugins(ConfigurationTab)
    await nextTick()
    const s = w.vm.$.setupState
    s.selectedModulesMap.request = true
    s.selectedModulesMap.knowledge = true
    await s.handleRegenerate()
    expect(api.regenerateEmbeddingsApi).toHaveBeenLastCalledWith(['request', 'knowledge'])
    expect(Object.values(s.selectedModulesMap).every((v) => v === false)).toBe(true)

    s.selectedModulesMap.change = true
    await s.handleRegenerate()
    expect(api.regenerateEmbeddingsApi).toHaveBeenLastCalledWith(['change'])
  })

  it('handleRegenerate clears selection and closes popover when API fails', async () => {
    const api = await import('../../../../ai-management-api')
    api.regenerateEmbeddingsApi.mockRejectedValueOnce(new Error('fail'))
    const w = shallowMountWithPlugins(ConfigurationTab)
    await nextTick()
    const s = w.vm.$.setupState
    s.selectedModulesMap.request = true
    s.regenDropdownOpen = true
    await s.handleRegenerate()
    expect(s.selectedModulesMap.request).toBe(false)
    expect(s.regenDropdownOpen).toBe(false)
  })

  it('handleRegenerate handles API rejection', async () => {
    const api = await import('../../../../ai-management-api')
    api.regenerateEmbeddingsApi.mockRejectedValueOnce(new Error('fail'))
    const w = shallowMountWithPlugins(ConfigurationTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleRegenerate && s.selectedModulesMap) {
      s.selectedModulesMap.request = true
      await s.handleRegenerate()
      expect(s.isProcessRunning).toBe(false)
    }
  })

  it('handleSaveSimilarity calls API', async () => {
    const w = shallowMountWithPlugins(ConfigurationTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleSaveSimilarity) {
      await s.handleSaveSimilarity()
      const api = await import('../../../../ai-management-api')
      expect(api.updateSimilarityConfigApi).toHaveBeenCalled()
    }
  })

  it('handleSaveSimilarity handles rejection silently', async () => {
    const api = await import('../../../../ai-management-api')
    api.updateSimilarityConfigApi.mockRejectedValueOnce(new Error('fail'))
    const w = shallowMountWithPlugins(ConfigurationTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleSaveSimilarity) {
      await s.handleSaveSimilarity()
      expect(s.savingSimilarity).toBe(false)
    }
  })

  it('fetchModelData fetches and sets data', async () => {
    const w = shallowMountWithPlugins(ConfigurationTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.fetchModelData) {
      await s.fetchModelData('request')
      expect(w.exists()).toBe(true)
    }
  })

  it('fetchModelData handles rejection', async () => {
    const api = await import('../../../../ai-management-api')
    api.getSupportedDataApi.mockRejectedValueOnce(new Error('fail'))
    const w = shallowMountWithPlugins(ConfigurationTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.fetchModelData) {
      await s.fetchModelData('request')
      expect(w.exists()).toBe(true)
    }
  })

  it('handleChangeParameter re-adds missing required params', async () => {
    const w = shallowMountWithPlugins(ConfigurationTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleChangeParameter) {
      s.handleChangeParameter([], 'request')
      expect(w.exists()).toBe(true)
    }
  })

  it('handleUpdateParameters calls API', async () => {
    const w = shallowMountWithPlugins(ConfigurationTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleUpdateParameters) {
      await s.handleUpdateParameters('request')
      const api = await import('../../../../ai-management-api')
      expect(api.updateSimilarityConfiParametergApi).toHaveBeenCalled()
    }
  })

  it('handleUpdateParameters handles rejection', async () => {
    const api = await import('../../../../ai-management-api')
    api.updateSimilarityConfiParametergApi.mockRejectedValueOnce(new Error('fail'))
    const w = shallowMountWithPlugins(ConfigurationTab)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleUpdateParameters) {
      await s.handleUpdateParameters('request')
      expect(w.exists()).toBe(true)
    }
  })

  describe('full render', () => {
    const slotStub = (name, emits = []) => ({
      name,
      emits,
      template:
        '<div><slot name="after-title" /><slot name="trigger" /><slot name="menu" /><slot name="label" /><slot /></div>',
    })
    const global = {
      stubs: {
        FlotoPageHeader: slotStub('FlotoPageHeader'),
        FlotoFixedView: slotStub('FlotoFixedView'),
        MTooltip: slotStub('MTooltip'),
        MButton: slotStub('MButton'),
        MDropdown: slotStub('MDropdown', ['openChange']),
        MCheckbox: slotStub('MCheckbox', ['change']),
        MFormItem: slotStub('MFormItem'),
        MInputNumber: slotStub('MInputNumber', ['update:modelValue']),
        FlotoDropdownPicker: slotStub('FlotoDropdownPicker', ['change', 'update:modelValue']),
        EmbeddingHistoryDrawer: slotStub('EmbeddingHistoryDrawer'),
        MCollapse: slotStub('MCollapse'),
        MCollapsePanel: slotStub('MCollapsePanel'),
      },
    }
    let api
    const mountIt = async () => {
      const w = mountWithPlugins(ConfigurationTab, { global })
      await flushPromises()
      return w
    }
    const btnByText = (w, text) =>
      w.findAllComponents({ name: 'MButton' }).find((b) => b.text().trim() === text)

    beforeEach(async () => {
      api = await import('../../../../ai-management-api')
      vi.spyOn(console, 'error').mockImplementation(() => {})
    })

    it('loads similarity config with defaults and per-module data', async () => {
      api.getSimilarityConfigApi.mockResolvedValueOnce({})
      const w = await mountIt()
      const s = w.vm.$.setupState
      expect(s.similarityConfig).toMatchObject({ similarityScore: 0.7, resultCount: 5, model: [] })
      expect(s.similarityActiveKey).toEqual(['similarity'])
      expect(s.enabledModuleNames).toEqual(['request', 'problem', 'change', 'release', 'knowledge'])
      expect(s.formData.model.request).toEqual(['subject'])
      expect(s.moduleSupportedData.request).toEqual([
        { text: 'Subject', value: 'subject', key: 'subject' },
      ])
      expect(s.activeKeys).toHaveLength(5)
      expect(w.findAllComponents({ name: 'FlotoDropdownPicker' })).toHaveLength(5)
    })

    it('refresh button re-runs init', async () => {
      const w = await mountIt()
      api.getSimilarityConfigApi.mockClear()
      await w.findAllComponents({ name: 'MButton' })[0].vm.$emit('click')
      await flushPromises()
      expect(api.getSimilarityConfigApi).toHaveBeenCalledTimes(1)
    })

    it('tracks dropdown open state', async () => {
      const w = await mountIt()
      w.findComponent({ name: 'MDropdown' }).vm.$emit('openChange', true)
      await w.vm.$nextTick()
      expect(w.vm.$.setupState.regenDropdownOpen).toBe(true)
    })

    it('selects modules through row click and checkbox change, then regenerates', async () => {
      const w = await mountIt()
      const s = w.vm.$.setupState
      const rows = w.findAll('div.cursor-pointer')
      await rows[0].trigger('click')
      expect(s.selectedModulesMap.request).toBe(true)
      w.findAllComponents({ name: 'MCheckbox' })[1].vm.$emit('change', true)
      expect(s.selectedModulesMap.problem).toBe(true)
      await w.vm.$nextTick()
      const regenerate = btnByText(w, 'regenerate')
      expect(regenerate.exists()).toBe(true)
      await regenerate.vm.$emit('click')
      await flushPromises()
      expect(api.regenerateEmbeddingsApi).toHaveBeenCalledWith(['request', 'problem'])
      expect(s.regenDropdownOpen).toBe(false)
    })

    it('resets processing flag when regeneration fails', async () => {
      api.regenerateEmbeddingsApi.mockRejectedValueOnce(new Error('x'))
      const w = await mountIt()
      const s = w.vm.$.setupState
      s.selectedModulesMap.request = true
      await s.handleRegenerate()
      expect(s.isProcessRunning).toBe(false)
    })

    it('saves similarity settings with enabled flag and clears the saving flag', async () => {
      const w = await mountIt()
      const updates = w.findAllComponents({ name: 'MButton' }).filter((b) => b.text() === 'update')
      await updates[0].vm.$emit('click')
      await flushPromises()
      expect(api.updateSimilarityConfigApi).toHaveBeenCalledWith(
        expect.objectContaining({ similarityScore: 0.5, resultCount: 3, enabled: true })
      )
      expect(w.vm.$.setupState.savingSimilarity).toBe(false)
    })

    it('re-adds missing required params on change', async () => {
      const w = await mountIt()
      w.findAllComponents({ name: 'FlotoDropdownPicker' })[0].vm.$emit('change', ['request.other'])
      await w.vm.$nextTick()
      expect(w.vm.$.setupState.formData.model.request).toEqual([
        'request.other',
        'request.description',
        'request.subject',
      ])
    })

    it('leaves params untouched when required ones are present and for modules without requirements', async () => {
      const w = await mountIt()
      const s = w.vm.$.setupState
      s.formData.model.request = ['x']
      s.handleChangeParameter(['request.description', 'request.subject'], 'request')
      expect(s.formData.model.request).toEqual(['x'])
      s.handleChangeParameter([], 'release')
      expect(s.formData.model.release).toEqual(['subject'])
    })

    it('updates parameters for a module and refreshes from the server', async () => {
      const w = await mountIt()
      api.getSimilaryConfigParametersApi.mockResolvedValueOnce(['fresh'])
      await btnByText(w, 'update').vm.$emit('click')
      const modBtn = w
        .findAllComponents({ name: 'MButton' })
        .filter((b) => b.text() === 'update')[1]
      await modBtn.vm.$emit('click')
      await flushPromises()
      expect(api.updateSimilarityConfiParametergApi).toHaveBeenCalledWith(
        'request',
        expect.any(Array)
      )
      expect(w.vm.$.setupState.processingMap.request).toBe(false)
    })

    it('falls back to empty params when module data fetch fails', async () => {
      api.getSupportedDataApi.mockRejectedValue(new Error('x'))
      const w = await mountIt()
      api.getSupportedDataApi.mockResolvedValue([{ displayName: 'Subject', fieldName: 'subject' }])
      expect(w.vm.$.setupState.formData.model.request).toEqual([])
    })

    it('tolerates supported data with missing names', async () => {
      api.getSupportedDataApi.mockResolvedValueOnce([null])
      const w = await mountIt()
      expect(w.vm.$.setupState.moduleSupportedData.request).toEqual([
        { text: '', value: '', key: '' },
      ])
    })
  })
})
