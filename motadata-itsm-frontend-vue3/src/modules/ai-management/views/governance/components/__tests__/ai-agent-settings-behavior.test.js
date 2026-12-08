import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ref } from 'vue'
import { shallowMount, flushPromises } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({
  modules: { value: ['ai_studio'] },
  fetchConfig: vi.fn(),
  setConfig: vi.fn(),
  getTools: vi.fn(),
  update: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: mocks.modules }),
}))
vi.mock('@/state/ai-governance/helpers', () => ({
  useAiGovernanceMethods: () => ({
    fetchAiGovernanceConfig: mocks.fetchConfig,
    setAiGovernanceConfig: mocks.setConfig,
  }),
  useAiGovernanceComputed: () => ({ aiGovernanceConfig: mocks.storeConfig }),
}))
vi.mock('@/modules/ai-management/ai-management-api', () => ({
  getAiGovernanceConfigApi: vi.fn(),
  updateAiGovernanceConfigApi: mocks.update,
  getAiStudioToolsSupportedDataApi: mocks.getTools,
}))

import AiAgentSettings from '../ai-agent-settings.vue'

const slotStub = { template: '<div><slot /><slot name="label" /></div>' }
const SwitchStub = {
  name: 'MSwitch',
  props: ['checked', 'disabled'],
  emits: ['change', 'update:checked'],
  template:
    '<button class="sw" :disabled="disabled" @click="$emit(\'change\', !checked); $emit(\'update:checked\', !checked)" />',
}
const CheckboxStub = {
  name: 'MCheckbox',
  props: ['checked', 'disabled'],
  emits: ['change'],
  template:
    '<input type="checkbox" class="cb" :disabled="disabled" :checked="checked" @change="$emit(\'change\', !checked)" />',
}
const ButtonStub = {
  name: 'MButton',
  props: ['disabled'],
  template: '<button class="btn" :disabled="disabled"><slot /></button>',
}
const PickerStub = {
  name: 'FlotoDropdownPicker',
  props: ['modelValue', 'disabled', 'options'],
  emits: ['change', 'update:modelValue'],
  template: '<div class="picker" />',
}
const drawer = (name) => ({
  name,
  props: ['open', 'modelValue', 'selectedTools', 'modules', 'tools', 'groups'],
  template: '<div />',
})

const baseConfig = () => ({
  enable: true,
  activePortalType: 'support_portal',
  memoryRetentionPeriod: '90',
  customMemoryRetentionDays: null,
  chatHistoryRetentionPeriod: '90',
  customChatHistoryRetentionDays: null,
  disableTools: [],
  piiConfig: { enabled: false, entities: [] },
  topicConfig: { enabled: false, topics: [] },
  blockedWordsConfig: { enabled: false, blockedWords: [] },
})

let wrapper
const mountIt = async (config = baseConfig()) => {
  mocks.fetchConfig.mockResolvedValue(config)
  wrapper = shallowMount(AiAgentSettings, {
    global: {
      stubs: {
        FlotoForm: slotStub,
        FlotoFormItem: slotStub,
        MRow: slotStub,
        MCol: slotStub,
        MCard: slotStub,
        MInputGroup: slotStub,
        MTooltip: slotStub,
        MSwitch: SwitchStub,
        MCheckbox: CheckboxStub,
        MButton: ButtonStub,
        FlotoDropdownPicker: PickerStub,
        RestrictedTopicsDrawer: drawer('RestrictedTopicsDrawer'),
        RestrictedWordsDrawer: drawer('RestrictedWordsDrawer'),
        AddPiiDrawer: drawer('AddPiiDrawer'),
        ToolsSelectionDrawer: drawer('ToolsSelectionDrawer'),
        MultipleTrigger: true,
      },
    },
  })
  await flushPromises()
  return wrapper
}

describe('ai-agent-settings behavior', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mocks.modules.value = ['ai_studio']
    mocks.storeConfig = ref(null)
    mocks.getTools.mockResolvedValue({
      modules: [{ key: 'm' }],
      toolsByModule: { m: [{ id: 't1', name: 'Tool1' }] },
      groupsByModule: { m: [{ name: 'G' }] },
    })
    mocks.update.mockResolvedValue(null)
  })
  afterEach(() => {
    wrapper?.unmount()
    vi.restoreAllMocks()
  })

  it('does not load anything when the AI Studio license is missing', async () => {
    mocks.modules.value = []
    await mountIt()
    expect(mocks.getTools).not.toHaveBeenCalled()
    expect(mocks.fetchConfig).not.toHaveBeenCalled()
  })

  it('loads tools and config, and passes tool data to the tools drawer', async () => {
    await mountIt()
    const d = wrapper.findComponent({ name: 'ToolsSelectionDrawer' })
    expect(d.props('modules')).toEqual([{ key: 'm' }])
    expect(d.props('tools')).toEqual({ m: [{ id: 't1', name: 'Tool1' }] })
    expect(d.props('groups')).toEqual({ m: [{ name: 'G' }] })
    expect(wrapper.vm.loading).toBe(false)
  })

  it('keeps defaults and stops loading when config fetch fails', async () => {
    mocks.fetchConfig.mockRejectedValue(new Error('x'))
    wrapper = shallowMount(AiAgentSettings, {
      global: {
        stubs: {
          FlotoForm: slotStub,
          FlotoFormItem: slotStub,
          MRow: slotStub,
          MCol: slotStub,
          MCard: slotStub,
          MSwitch: SwitchStub,
          MCheckbox: CheckboxStub,
        },
      },
    })
    await flushPromises()
    expect(wrapper.vm.loading).toBe(false)
    expect(console.error).toHaveBeenCalled()
    expect(wrapper.find('.manage-pii-card').exists()).toBe(false)
  })

  it('tolerates a tools API failure and an empty tools payload', async () => {
    mocks.getTools.mockRejectedValueOnce(new Error('x'))
    await mountIt()
    expect(wrapper.findComponent({ name: 'ToolsSelectionDrawer' }).props('tools')).toEqual({})
    wrapper.unmount()
    mocks.getTools.mockResolvedValueOnce({ modules: [], toolsByModule: {} })
    await mountIt()
    expect(wrapper.findComponent({ name: 'ToolsSelectionDrawer' }).props('modules')).toEqual([])
  })

  it('disabling the global switch clears the portal and disables portal checkboxes', async () => {
    await mountIt()
    expect(wrapper.findAll('.cb').every((c) => !c.attributes('disabled'))).toBe(true)
    await wrapper.findAll('.sw')[0].trigger('click')
    await wrapper.vm.handleUpdateSettings()
    expect(mocks.update).toHaveBeenCalledWith({ enable: false, activePortalType: null })
    expect(wrapper.findAll('.cb').every((c) => c.attributes('disabled') !== undefined)).toBe(true)
  })

  it.each([
    ['support_portal', 'technician_portal', true, 'both'],
    ['both', 'support_portal', false, 'technician_portal'],
    ['both', 'technician_portal', false, 'support_portal'],
    ['support_portal', 'support_portal', false, null],
    ['support_portal', 'support_portal', true, 'support_portal'],
    [null, 'technician_portal', true, 'technician_portal'],
    ['support_portal', 'technician_portal', false, 'support_portal'],
  ])('portal %s + toggle %s(%s) -> %s', async (start, key, checked, expected) => {
    await mountIt({ ...baseConfig(), activePortalType: start })
    const idx = key === 'support_portal' ? 0 : 1
    const comps = wrapper.findAllComponents({ name: 'MCheckbox' })
    comps[idx].vm.$emit('change', checked)
    await flushPromises()
    expect(wrapper.vm.$.setupState.settings.activePortalType).toBe(expected)
  })

  it('shows the checkbox as checked for both portals when type is both', async () => {
    await mountIt({ ...baseConfig(), activePortalType: 'both' })
    const comps = wrapper.findAllComponents({ name: 'MCheckbox' })
    expect(comps.map((c) => c.props('checked'))).toEqual([true, true])
  })

  it.each([
    ['memoryRetentionPeriod', 0, 'customMemoryRetentionDays'],
    ['chatHistoryRetentionPeriod', 1, 'customChatHistoryRetentionDays'],
  ])('%s: custom keeps days, preset resets them', async (key, idx, daysKey) => {
    await mountIt()
    const picker = wrapper.findAllComponents({ name: 'FlotoDropdownPicker' })[idx]
    picker.vm.$emit('change', 'custom')
    const s = wrapper.vm.$.setupState.settings
    s[daysKey] = 45
    picker.vm.$emit('change', 'custom')
    expect(s[key]).toBe('custom')
    expect(s[daysKey]).toBe(45)
    picker.vm.$emit('change', '30')
    expect(s[key]).toBe('30')
    expect(s[daysKey]).toBeNull()
  })

  it('saves both retention fields together when only the custom days changed', async () => {
    await mountIt({
      ...baseConfig(),
      memoryRetentionPeriod: 'custom',
      customMemoryRetentionDays: 10,
    })
    wrapper.vm.$.setupState.settings.customMemoryRetentionDays = 20
    mocks.update.mockResolvedValue({
      ...baseConfig(),
      memoryRetentionPeriod: 'custom',
      customMemoryRetentionDays: 20,
    })
    await wrapper.vm.handleUpdateSettings()
    expect(mocks.update).toHaveBeenCalledWith({
      memoryRetentionPeriod: 'custom',
      customMemoryRetentionDays: 20,
    })
    expect(mocks.setConfig).toHaveBeenCalled()
  })

  it('saves chat-history retention pair when the period changes', async () => {
    await mountIt()
    const s = wrapper.vm.$.setupState.settings
    s.chatHistoryRetentionPeriod = '180'
    await wrapper.vm.handleUpdateSettings()
    expect(mocks.update).toHaveBeenCalledWith({
      chatHistoryRetentionPeriod: '180',
      customChatHistoryRetentionDays: null,
    })
  })

  it('skips the API when nothing changed', async () => {
    await mountIt()
    await wrapper.vm.handleUpdateSettings()
    expect(mocks.update).not.toHaveBeenCalled()
    expect(wrapper.vm.loading).toBe(false)
  })

  it('sends the full settings when no baseline exists (config load skipped)', async () => {
    mocks.modules.value = []
    await mountIt()
    await wrapper.vm.handleUpdateSettings()
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({ enable: false, memoryRetentionPeriod: '90' })
    )
  })

  it('stores the server response as the new baseline and in the store', async () => {
    await mountIt()
    const updated = { ...baseConfig(), enable: false }
    mocks.update.mockResolvedValue(updated)
    wrapper.vm.$.setupState.settings.enable = false
    await wrapper.vm.handleUpdateSettings()
    expect(mocks.setConfig).toHaveBeenCalledWith(updated)
    mocks.update.mockClear()
    await wrapper.vm.handleUpdateSettings()
    expect(mocks.update).not.toHaveBeenCalled()
  })

  it('recovers from an update API error', async () => {
    await mountIt()
    mocks.update.mockRejectedValue(new Error('boom'))
    wrapper.vm.$.setupState.settings.enable = false
    await wrapper.vm.handleUpdateSettings()
    expect(console.error).toHaveBeenCalled()
    expect(mocks.setConfig).not.toHaveBeenCalled()
    expect(wrapper.vm.loading).toBe(false)
  })

  it('syncs local settings when the store config changes (socket refresh)', async () => {
    await mountIt()
    mocks.storeConfig.value = { ...baseConfig(), activePortalType: 'both' }
    await flushPromises()
    expect(wrapper.vm.$.setupState.settings.activePortalType).toBe('both')
    await wrapper.vm.handleUpdateSettings()
    expect(mocks.update).not.toHaveBeenCalled()
  })

  describe.each([
    ['PII', 'piiConfig', 'entities', 'AddPiiDrawer', 0],
    ['topics', 'topicConfig', 'topics', 'RestrictedTopicsDrawer', 1],
    ['blocked words', 'blockedWordsConfig', 'blockedWords', 'RestrictedWordsDrawer', 2],
  ])('%s section', (_l, cfgKey, listKey, drawerName, switchIdx) => {
    it('is hidden until enabled, then shows the empty state and Add button', async () => {
      await mountIt()
      expect(wrapper.find('.manage-pii-card').exists()).toBe(false)
      await wrapper.findAll('.sw')[switchIdx + 1].trigger('click')
      expect(wrapper.vm.$.setupState.settings[cfgKey].enabled).toBe(true)
      expect(wrapper.findAll('.manage-pii-card')).toHaveLength(1)
      expect(wrapper.find('.manage-pii-card .btn').text()).not.toContain('manage')
    })

    it('shows the count and Manage label once items exist, and opens the drawer', async () => {
      await mountIt({
        ...baseConfig(),
        [cfgKey]: { enabled: true, [listKey]: ['a', 'b'] },
      })
      const card = wrapper.find('.manage-pii-card')
      expect(card.text()).toContain('2')
      expect(card.find('.btn').text()).toMatch(/manage/)
      await card.find('.btn').trigger('click')
      expect(wrapper.findComponent({ name: drawerName }).props('open')).toBe(true)
    })

    it('recreates a missing config object when toggled', async () => {
      await mountIt()
      const s = wrapper.vm.$.setupState
      s.settings[cfgKey] = null
      const fn = {
        piiConfig: s.updatePiiConfigEnabled,
        topicConfig: s.updateTopicConfigEnabled,
        blockedWordsConfig: s.updateBlockedWordsConfigEnabled,
      }[cfgKey]
      fn(true)
      expect(s.settings[cfgKey]).toEqual({ enabled: true, [listKey]: [] })
    })
  })

  it('onPiiSave copies the list, enabling PII when config was missing, and closes the drawer', async () => {
    await mountIt()
    const s = wrapper.vm.$.setupState
    s.settings.piiConfig = null
    const list = ['EMAIL']
    s.onPiiSave(list)
    expect(s.settings.piiConfig).toEqual({ enabled: true, entities: ['EMAIL'] })
    expect(s.settings.piiConfig.entities).not.toBe(list)
  })

  it('PII drawer v-model update writes entities, creating config if absent', async () => {
    await mountIt()
    const s = wrapper.vm.$.setupState
    s.settings.piiConfig = null
    await flushPromises()
    wrapper.findComponent({ name: 'AddPiiDrawer' }).vm.$emit('update:modelValue', ['SSN'])
    expect(s.settings.piiConfig).toEqual({ enabled: false, entities: ['SSN'] })
  })

  it('topics and words drawers save and close', async () => {
    await mountIt()
    const s = wrapper.vm.$.setupState
    s.topicsDrawerOpen = true
    s.wordsDrawerOpen = true
    wrapper.findComponent({ name: 'RestrictedTopicsDrawer' }).vm.$emit('save', ['t'])
    wrapper.findComponent({ name: 'RestrictedWordsDrawer' }).vm.$emit('save', undefined)
    expect(s.settings.topicConfig.topics).toEqual(['t'])
    expect(s.settings.blockedWordsConfig.blockedWords).toEqual([])
    expect(s.topicsDrawerOpen).toBe(false)
    expect(s.wordsDrawerOpen).toBe(false)
  })

  it('tools drawer add replaces disabled tools (null becomes empty)', async () => {
    await mountIt()
    const d = wrapper.findComponent({ name: 'ToolsSelectionDrawer' })
    d.vm.$emit('add', ['t1'])
    await flushPromises()
    expect(wrapper.vm.$.setupState.settings.disableTools).toEqual(['t1'])
    d.vm.$emit('add', null)
    expect(wrapper.vm.$.setupState.settings.disableTools).toEqual([])
  })

  it('allToolsFlattened maps every module tool to a label/value option', async () => {
    await mountIt()
    expect(wrapper.vm.$.setupState.allToolsFlattened).toEqual([{ label: 'Tool1', value: 't1' }])
  })

  it('removeBlockedWord removes by index after the delay and toggles loading', async () => {
    vi.useFakeTimers()
    try {
      await mountIt({
        ...baseConfig(),
        blockedWordsConfig: { enabled: true, blockedWords: ['a', 'b'] },
      })
      const s = wrapper.vm.$.setupState
      const p = s.removeBlockedWord(0)
      expect(s.loading).toBe(true)
      await vi.advanceTimersByTimeAsync(300)
      await p
      expect(s.settings.blockedWordsConfig.blockedWords).toEqual(['b'])
      expect(s.loading).toBe(false)
    } finally {
      vi.useRealTimers()
    }
  })

  it('model access and blocked-model handlers update settings', async () => {
    await mountIt()
    const s = wrapper.vm.$.setupState
    s.handleModelAccessPolicyChange('allowed')
    s.handleBlockedModelsChange(['m1'])
    s.handleDisableToolsChange(['x'])
    expect(s.settings.modelAccessPolicyMode).toBe('allowed')
    expect(s.settings.blockedModels).toEqual(['m1'])
    expect(s.settings.disableTools).toEqual(['x'])
  })
})
