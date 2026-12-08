import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

const mockGetModuleRoute = vi.fn((mod, sub, args) => ({
  name: sub ? `${mod}.${sub}` : mod,
  ...(args || {}),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: mockGetModuleRoute }),
}))

const mockGetAiModelApi = vi.fn()
vi.mock('../../../ai-management-api', () => ({
  getAiModelApi: (...args) => mockGetAiModelApi(...args),
}))

const mockPush = vi.fn()
const mockReplace = vi.fn()
vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useRouter: () => ({ push: mockPush, replace: mockReplace }),
    useRoute: () => ({ params: { id: 11 }, query: {} }),
  }
})

vi.mock('@/utils/id', () => ({ generateId: vi.fn(() => 'gen-id') }))
vi.mock('@/constants', () => ({ default: { AI_AGENT: 'ai_agent' } }))

vi.mock('../../../components/create-agent-form.vue', () => ({
  default: { name: 'CreateAgentForm', template: '<div />', props: ['modelValue', 'readonly'] },
}))
vi.mock('../../../components/version-history-drawer.vue', () => ({
  default: {
    name: 'VersionHistoryDrawer',
    template: '<div />',
    props: ['open', 'moduleName', 'agentUuid'],
    emits: ['view', 'restore', 'update:open'],
  },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import View from '../view.vue'

describe('views/ai-studio/view.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetAiModelApi.mockResolvedValue({
      id: 11,
      uuid: 'uuid-11',
      name: 'A',
      aiKnowledgeRetrievalConfig: { aiKnowledgeSetIds: [1], topK: 8 },
      suggestedActions: [{ title: 'X' }, { title: 'Y', guid: 'pre' }],
      versionStatus: 'draft',
    })
  })

  it('mounts', async () => {
    const w = shallowMountWithPlugins(View)
    expect(w.exists()).toBe(true)
    await flushPromises()
  })

  it('loads agent data on mount and populates formData', async () => {
    const w = shallowMountWithPlugins(View)
    await flushPromises()
    expect(mockGetAiModelApi).toHaveBeenCalledWith('ai_agent', 11)
    expect(w.vm.$.setupState.formData.name).toBe('A')
    expect(w.vm.$.setupState.agentUuid).toBe('uuid-11')
    expect(w.vm.$.setupState.loading).toBe(false)
  })

  it('mapTransformedDataToFormData assigns guid to suggestedActions when missing', async () => {
    const w = shallowMountWithPlugins(View)
    await flushPromises()
    const actions = w.vm.$.setupState.formData.suggestedActions
    expect(actions[0].guid).toBe('gen-id')
    expect(actions[1].guid).toBe('pre')
  })

  it('maps guardrailsInstruction from agent data into formData', async () => {
    mockGetAiModelApi.mockResolvedValueOnce({
      id: 11,
      uuid: 'uuid-11',
      guardrailsInstruction: 'Never share internal server names',
    })
    const w = shallowMountWithPlugins(View)
    await flushPromises()
    expect(w.vm.$.setupState.formData.guardrailsInstruction).toBe(
      'Never share internal server names'
    )
  })

  it('defaults guardrailsInstruction to empty string when not configured', async () => {
    const w = shallowMountWithPlugins(View)
    await flushPromises()
    expect(w.vm.$.setupState.formData.guardrailsInstruction).toBe('')
  })

  it('redirects to 404 when API rejects', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mockGetAiModelApi.mockRejectedValueOnce(new Error('no'))
    shallowMountWithPlugins(View)
    await flushPromises()
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('handleEdit navigates to edit route', () => {
    const w = shallowMountWithPlugins(View)
    w.vm.$.setupState.handleEdit()
    expect(mockGetModuleRoute).toHaveBeenCalledWith('ai-studio', 'edit', { params: { id: 11 } })
    expect(mockPush).toHaveBeenCalled()
  })

  it('handleVersionHistory opens drawer', () => {
    const w = shallowMountWithPlugins(View)
    expect(w.vm.$.setupState.versionHistoryOpen).toBe(false)
    w.vm.$.setupState.handleVersionHistory()
    expect(w.vm.$.setupState.versionHistoryOpen).toBe(true)
  })

  it('handleRestoreVersion reloads agent data without showing loader', async () => {
    const w = shallowMountWithPlugins(View)
    await flushPromises()
    mockGetAiModelApi.mockClear()
    await w.vm.$.setupState.handleRestoreVersion()
    expect(mockGetAiModelApi).toHaveBeenCalled()
  })

  it('handleViewVersion is callable (TODO stub)', () => {
    const w = shallowMountWithPlugins(View)
    expect(() => w.vm.$.setupState.handleViewVersion({ id: 1 })).not.toThrow()
  })
})
