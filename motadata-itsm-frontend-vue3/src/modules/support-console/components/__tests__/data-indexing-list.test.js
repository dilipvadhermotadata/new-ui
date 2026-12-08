import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k, __tc: (k) => k }),
}))

const mockReindexApi = vi.fn()
vi.mock('../../support-console-api', () => ({
  reindexApi: (...args) => mockReindexApi(...args),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hw',
    ASSET_SOFTWARE: 'asset_sw',
    ASSET_NON_IT: 'asset_ni',
    ASSET_CONSUMABLE: 'asset_co',
    CMDB: 'cmdb',
    TASK: 'task',
    CONTRACT: 'contract',
    PURCHASE: 'purchase',
    PROJECT: 'project',
    USER_SURVEY: 'user_survey',
    KNOWLEDGE: 'knowledge',
    ANNOUNCEMENT: 'announcement',
    AI_STUDIO: 'ai_studio',
    USER_DATA: 'user_data',
    ORGANIZATIONAL_DATA: 'organizational_data',
  },
}))

const mockAvailableModules = vi.hoisted(() => ({ value: [] }))
const ALL_LICENSE_MODULES = [
  'request',
  'problem',
  'change',
  'release',
  'asset',
  'cmdb',
  'task',
  'contract',
  'purchase',
  'project',
  'ai_studio',
]

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: mockAvailableModules,
  }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: { value: ['admin.user_survey_management', 'admin.knowledge_management'] },
  }),
}))

import DataIndexingList from '../data-indexing-list.vue'

const stubs = {
  FlotoForm: {
    template:
      '<form><slot name="trigger" /><slot /><slot name="header" /><slot name="submit" :hide="() => {}" :submit="() => {}" /></form>',
  },
  FlotoAnchorLink: { template: '<a><slot /></a>' },
  MIcon: { template: '<i />' },
  MButton: { template: '<button><slot /></button>' },
  MRow: { template: '<div><slot /></div>' },
  MCol: { template: '<div><slot /></div>' },
  MCheckbox: { template: '<input type="checkbox" />' },
  MCheckboxGroup: { template: '<div><slot /></div>' },
}

describe('DataIndexingList', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
    mockReindexApi.mockResolvedValue({})
  })
  afterEach(() => vi.useRealTimers())

  const mount = () => shallowMount(DataIndexingList, { global: { stubs } })

  beforeEach(() => {
    mockAvailableModules.value = [...ALL_LICENSE_MODULES]
  })

  it('renders', () => {
    expect(mount().exists()).toBe(true)
  })

  it('allAvailableModules contains license + allowed modules', () => {
    const w = mount()
    const keys = w.vm.$.setupState.allAvailableModules.map((m) => m.key)
    expect(keys).toContain('request')
    expect(keys).toContain('user_survey')
    expect(keys).toContain('knowledge')
    expect(keys).toContain('announcement')
    expect(keys).toContain('user_data')
  })

  it('shows user data but hides organizational data without AI license', () => {
    mockAvailableModules.value = ALL_LICENSE_MODULES.filter((m) => m !== 'ai_studio')
    const w = mount()
    const keys = w.vm.$.setupState.allAvailableModules.map((m) => m.key)
    expect(keys).toContain('user_data')
    expect(keys).not.toContain('organizational_data')
  })

  it('shows organizational data with AI license', () => {
    const w = mount()
    const keys = w.vm.$.setupState.allAvailableModules.map((m) => m.key)
    expect(keys).toContain('organizational_data')
  })

  it('user data indexes only users; organizational data includes user groups', () => {
    const w = mount()
    const { transformIndexingData } = w.vm.$.setupState
    expect(transformIndexingData(['user_data'])).toEqual(['user'])
    const orgData = transformIndexingData(['organizational_data'])
    expect(orgData).toContain('user_group')
    expect(orgData).not.toContain('user')
  })

  it('triggerAction emits trigger and opens after timeout', () => {
    const w = mount()
    w.vm.$.setupState.triggerAction()
    expect(w.emitted('trigger')).toBeTruthy()
    vi.advanceTimersByTime(500)
    expect(w.vm.$.setupState.isOpen).toBe(true)
  })

  it('handleSelectAll(true) selects all', () => {
    const w = mount()
    w.vm.$.setupState.handleSelectAll({ target: { checked: true } })
    expect(w.vm.$.setupState.selectedAll).toBe(true)
    expect(w.vm.$.setupState.selectedModules.length).toBe(
      w.vm.$.setupState.allAvailableModules.length
    )
  })

  it('handleSelectAll(false) clears all', () => {
    const w = mount()
    w.vm.$.setupState.handleSelectAll(false)
    expect(w.vm.$.setupState.selectedAll).toBe(false)
    expect(w.vm.$.setupState.selectedModules).toEqual([])
  })

  it('watcher: selectedAll becomes false when partial', async () => {
    const w = mount()
    w.vm.$.setupState.selectedAll = true
    w.vm.$.setupState.selectedModules = ['request']
    await flushPromises()
    expect(w.vm.$.setupState.selectedAll).toBe(false)
  })

  it('watcher: selectedAll becomes true when all selected', async () => {
    const w = mount()
    const all = w.vm.$.setupState.allAvailableModules.map((m) => m.key)
    w.vm.$.setupState.selectedModules = all
    await flushPromises()
    expect(w.vm.$.setupState.selectedAll).toBe(true)
  })

  it('handleSubmitReindex calls reindexApi and clears state', async () => {
    const w = mount()
    w.vm.$.setupState.selectedModules = ['request', 'user_data', 'organizational_data']
    w.vm.$.setupState.handleSubmitReindex()
    vi.runAllTimers()
    await flushPromises()
    expect(mockReindexApi).toHaveBeenCalled()
    const data = mockReindexApi.mock.calls[0][0]
    expect(data).toContain('request')
    expect(data).toContain('user')
    expect(data).toContain('priority')
    expect(w.vm.$.setupState.reindexProcessing).toBe(false)
  })

  it('handleSubmitReindex sets reindexProcessing to true initially', () => {
    const w = mount()
    w.vm.$.setupState.selectedModules = ['request']
    w.vm.$.setupState.handleSubmitReindex()
    expect(w.vm.$.setupState.reindexProcessing).toBe(true)
  })
})
