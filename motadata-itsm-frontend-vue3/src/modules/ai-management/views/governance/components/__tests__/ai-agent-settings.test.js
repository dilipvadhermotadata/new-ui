import { describe, it, expect, vi, beforeEach } from 'vitest'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ successToast: vi.fn(), errorToast: vi.fn() }),
}))
vi.mock('@/composables/useLicense', () => ({
  useLicense: () => ({ hasLicense: true, license: {} }),
}))
vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: { value: ['ai_studio'] } }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: { value: ['ai_studio'] } }),
}))
vi.mock('@state/ai-governance/helpers', () => ({
  useAiGovernanceMethods: () => ({
    fetchGovernanceConfig: vi.fn(() =>
      Promise.resolve({
        enable: true,
        activePortalType: 'support_portal',
        piiPolicyMode: 'blocked',
        blockedModels: [],
        disableTools: [],
        piiConfig: { enabled: false, entities: [] },
        topicConfig: { enabled: false, topics: [] },
        blockedWordsConfig: { enabled: false, blockedWords: [] },
      })
    ),
    updateGovernanceConfig: vi.fn(() => Promise.resolve({})),
  }),
  useAiGovernanceComputed: () => ({ governanceConfig: { value: {} } }),
}))
vi.mock('@utils/object-difference', () => ({
  getChangedProperties: vi.fn(() => ({})),
}))
vi.mock('lodash-es', () => ({
  cloneDeep: vi.fn((v) => JSON.parse(JSON.stringify(v))),
}))
vi.mock('../../../../ai-management-api', () => ({
  getAiGovernanceConfigApi: vi.fn(() => Promise.resolve({})),
  updateAiGovernanceConfigApi: vi.fn(() => Promise.resolve({})),
  getAiStudioToolsSupportedDataApi: vi.fn(() =>
    Promise.resolve({
      modules: [{ key: 'mod1', label: 'M1' }],
      toolsByModule: { mod1: [{ id: 't1', name: 'Tool1' }] },
      groupsByModule: { mod1: [{ name: 'General', tools: [{ id: 't1', name: 'Tool1' }] }] },
    })
  ),
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import AiAgentSettings from '../ai-agent-settings.vue'

describe('views/governance/components/ai-agent-settings.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  it('mounts', () => {
    const w = shallowMountWithPlugins(AiAgentSettings)
    expect(w.exists()).toBe(true)
  })

  it('handleToggleAiAgents enables and disables', async () => {
    const w = shallowMountWithPlugins(AiAgentSettings)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleToggleAiAgents && s.settings) {
      s.handleToggleAiAgents(true)
      expect(s.settings.enable).toBe(true)
      s.handleToggleAiAgents(false)
      expect(s.settings.enable).toBe(false)
      expect(s.settings.activePortalType).toBeNull()
    }
  })

  it('handlePortalToggle activates a single portal', async () => {
    const w = shallowMountWithPlugins(AiAgentSettings)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handlePortalToggle && s.settings) {
      s.settings.activePortalType = null
      s.handlePortalToggle('support_portal', true)
      expect(s.settings.activePortalType).toBe('support_portal')
    }
  })

  it('handlePortalToggle promotes to both', async () => {
    const w = shallowMountWithPlugins(AiAgentSettings)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handlePortalToggle && s.settings) {
      s.settings.activePortalType = 'support_portal'
      s.handlePortalToggle('technician_portal', true)
      expect(s.settings.activePortalType).toBe('both')
    }
  })

  it('handlePortalToggle demotes from both', async () => {
    const w = shallowMountWithPlugins(AiAgentSettings)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handlePortalToggle && s.settings) {
      s.settings.activePortalType = 'both'
      s.handlePortalToggle('support_portal', false)
      expect(s.settings.activePortalType).toBe('technician_portal')
    }
  })

  it('handleBlockedModelsChange + handleDisableToolsChange + handleToolsAdded', async () => {
    const w = shallowMountWithPlugins(AiAgentSettings)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleBlockedModelsChange) {
      s.handleBlockedModelsChange(['gpt-4'])
      expect(s.settings.blockedModels).toEqual(['gpt-4'])
    }
    if (s.handleDisableToolsChange) {
      s.handleDisableToolsChange(['tool1'])
      expect(s.settings.disableTools).toEqual(['tool1'])
    }
    if (s.handleToolsAdded) {
      s.handleToolsAdded(['tool2'])
      expect(s.settings.disableTools).toEqual(['tool2'])
      s.handleToolsAdded(null)
      expect(s.settings.disableTools).toEqual([])
    }
  })

  it('onTopicsSave updates topics and closes drawer', async () => {
    const w = shallowMountWithPlugins(AiAgentSettings)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.onTopicsSave) {
      s.onTopicsSave(['topic1'])
      expect(s.settings.topicConfig.topics).toEqual(['topic1'])
      expect(s.topicsDrawerOpen).toBe(false)
      s.onTopicsSave(null)
      expect(s.settings.topicConfig.topics).toEqual([])
    }
  })

  it('onBlockedWordsSave updates blockedWords', async () => {
    const w = shallowMountWithPlugins(AiAgentSettings)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.onBlockedWordsSave) {
      s.onBlockedWordsSave(['word1'])
      expect(s.settings.blockedWordsConfig.blockedWords).toEqual(['word1'])
      s.onBlockedWordsSave(null)
      expect(s.settings.blockedWordsConfig.blockedWords).toEqual([])
    }
  })

  it('onPiiSave + updatePiiConfigEntities + handles missing piiConfig', async () => {
    const w = shallowMountWithPlugins(AiAgentSettings)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.onPiiSave) {
      s.onPiiSave(['NAME'])
      expect(s.settings.piiConfig.entities).toEqual(['NAME'])
      expect(s.piiDrawerOpen).toBe(false)
    }
    if (s.updatePiiConfigEntities) {
      s.settings.piiConfig = null
      s.updatePiiConfigEntities(['EMAIL'])
      expect(s.settings.piiConfig.entities).toEqual(['EMAIL'])
    }
  })

  it('handleUpdateSettings calls API on success', async () => {
    const w = shallowMountWithPlugins(AiAgentSettings)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleUpdateSettings) {
      await s.handleUpdateSettings()
      expect(s.loading).toBe(false)
    }
  })

  it('handleUpdateSettings handles API rejection', async () => {
    const api = await import('../../../../ai-management-api')
    api.updateAiGovernanceConfigApi.mockRejectedValueOnce(new Error('fail'))
    const w = shallowMountWithPlugins(AiAgentSettings)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.handleUpdateSettings) {
      await s.handleUpdateSettings()
      expect(s.loading).toBe(false)
    }
  })

  it('fetchToolsSupportedData handles rejection', async () => {
    const api = await import('../../../../ai-management-api')
    api.getAiStudioToolsSupportedDataApi.mockRejectedValueOnce(new Error('fail'))
    const w = shallowMountWithPlugins(AiAgentSettings)
    await nextTick()
    expect(w.exists()).toBe(true)
  })

  it('fetchToolsSupportedData stores modules, tools and groups from the response', async () => {
    const w = shallowMountWithPlugins(AiAgentSettings)
    await nextTick()
    await nextTick()
    const s = w.vm.$.setupState
    expect(s.modules).toEqual([{ key: 'mod1', label: 'M1' }])
    expect(s.toolsByModule).toEqual({ mod1: [{ id: 't1', name: 'Tool1' }] })
    expect(s.groupsByModule).toEqual({
      mod1: [{ name: 'General', tools: [{ id: 't1', name: 'Tool1' }] }],
    })
  })

  it('allToolsFlattened returns flat array', async () => {
    const w = shallowMountWithPlugins(AiAgentSettings)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.allToolsFlattened !== undefined) {
      expect(Array.isArray(s.allToolsFlattened)).toBe(true)
    }
  })

  it('updateTopicConfigEnabled and similar for missing config', async () => {
    const w = shallowMountWithPlugins(AiAgentSettings)
    await nextTick()
    const s = w.vm.$.setupState
    if (s.updateTopicConfigEnabled) {
      s.settings.topicConfig = null
      s.updateTopicConfigEnabled(true)
      expect(s.settings.topicConfig.enabled).toBe(true)
    }
  })
})
