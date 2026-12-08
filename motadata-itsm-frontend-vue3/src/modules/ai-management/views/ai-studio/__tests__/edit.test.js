import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ successToast: vi.fn(), errorToast: vi.fn() }),
}))

const mockGetModuleRoute = vi.fn((mod) => ({ name: mod }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: mockGetModuleRoute }),
}))

const mockGetAiModelApi = vi.fn()
const mockUpdateAiModelApi = vi.fn()
vi.mock('../../../ai-management-api', () => ({
  getAiModelApi: (...args) => mockGetAiModelApi(...args),
  updateAiModelApi: (...args) => mockUpdateAiModelApi(...args),
}))

const mockPush = vi.fn()
const mockReplace = vi.fn()
vi.mock('vue-router', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useRouter: () => ({ push: mockPush, replace: mockReplace }),
    useRoute: () => ({ params: { id: 5 }, query: {} }),
  }
})

vi.mock('@/utils/object-difference', () => ({
  getChangedProperties: vi.fn((orig, next) => {
    const out = {}
    for (const k of Object.keys(next)) {
      if (JSON.stringify(orig?.[k]) !== JSON.stringify(next[k])) out[k] = next[k]
    }
    return out
  }),
}))
vi.mock('@/utils/id', () => ({ generateId: vi.fn(() => 'gen-id') }))

vi.mock('../../../components/create-agent-form.vue', () => ({
  default: {
    name: 'CreateAgentForm',
    template: '<div class="stub-CreateAgentForm" />',
    props: ['modelValue'],
    emits: ['submit', 'update:modelValue'],
  },
}))
vi.mock('../../../components/agent-builder-chat.vue', () => ({
  default: { name: 'AgentBuilderChat', template: '<div />', props: ['modelValue'] },
}))
vi.mock('../../../components/version-history-drawer.vue', () => ({
  default: {
    name: 'VersionHistoryDrawer',
    template: '<div />',
    props: ['open', 'moduleName', 'agentUuid'],
    emits: ['view', 'restore', 'update:open'],
  },
}))
vi.mock('@/constants', () => ({ default: { AI_AGENT: 'ai_agent' } }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import Edit from '../edit.vue'

const fullAgentData = {
  id: 5,
  uuid: 'uuid-5',
  name: 'My Agent',
  description: 'Desc',
  avatar: 'a.png',
  iconAttachment: { id: 1 },
  icon: 'agent',
  tags: ['t1'],
  modelProviderId: 'mp-1',
  accessLevel: 'private',
  groupIds: [1],
  userIds: [2],
  persona: 'p',
  goal: 'g',
  instruction: 'i',
  aiKnowledgeRetrievalConfig: { aiKnowledgeSetIds: [9], topK: 7, vectorScore: 0.8 },
  tools: [{ id: 't1' }],
  welcomeMessage: 'Hi',
  suggestedActions: [{ title: 'Open ticket' }, { title: 'Close', guid: 'g1' }],
  guardrailsInstruction: 'no swearing',
  restrictedWords: ['bad'],
  restrictedTopics: [1, 2],
  piiConfig: { enabled: true, entities: ['email'] },
  versionStatus: 'draft',
  canDelete: true,
}

describe('views/ai-studio/edit.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetAiModelApi.mockResolvedValue(fullAgentData)
    mockUpdateAiModelApi.mockResolvedValue({})
  })

  it('mounts', async () => {
    const w = shallowMountWithPlugins(Edit)
    expect(w.exists()).toBe(true)
    await flushPromises()
  })

  it('loadAgentData populates formData from API on mount', async () => {
    const w = shallowMountWithPlugins(Edit)
    await flushPromises()
    expect(mockGetAiModelApi).toHaveBeenCalledWith('ai_agent', 5)
    expect(w.vm.$.setupState.formData.name).toBe('My Agent')
    expect(w.vm.$.setupState.formData.aiKnowledgeRetrievalConfig.topK).toBe(7)
    expect(w.vm.$.setupState.agentUuid).toBe('uuid-5')
    expect(w.vm.$.setupState.loading).toBe(false)
  })

  it('isOobAgent is true when canDelete is false', async () => {
    mockGetAiModelApi.mockResolvedValueOnce({ ...fullAgentData, canDelete: false })
    const w = shallowMountWithPlugins(Edit)
    await flushPromises()
    expect(w.vm.$.setupState.isOobAgent).toBe(true)
  })

  it('loadAgentData redirects to 404 on error', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mockGetAiModelApi.mockRejectedValueOnce(new Error('no'))
    shallowMountWithPlugins(Edit)
    await flushPromises()
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('mapTransformedDataToFormData provides guid for suggestedActions that lack one', async () => {
    const w = shallowMountWithPlugins(Edit)
    await flushPromises()
    const actions = w.vm.$.setupState.formData.suggestedActions
    expect(actions[0].guid).toBe('gen-id')
    expect(actions[1].guid).toBe('g1')
  })

  it('hasFormChanges is false when originalFormData not yet loaded', () => {
    const w = shallowMountWithPlugins(Edit)
    w.vm.$.setupState.originalFormData = null
    expect(w.vm.$.setupState.hasFormChanges).toBe(false)
  })

  it('hasFormChanges is true after a field changes', async () => {
    const w = shallowMountWithPlugins(Edit)
    await flushPromises()
    w.vm.$.setupState.formData.name = 'Changed'
    expect(w.vm.$.setupState.hasFormChanges).toBe(true)
  })

  it('showPublishButton is false when versionStatus is published', async () => {
    mockGetAiModelApi.mockResolvedValueOnce({ ...fullAgentData, versionStatus: 'published' })
    const w = shallowMountWithPlugins(Edit)
    await flushPromises()
    expect(w.vm.$.setupState.showPublishButton).toBe(false)
  })

  it('handlePublish sets publishing=true and submits', async () => {
    const w = shallowMountWithPlugins(Edit)
    await flushPromises()
    const submitSpy = vi.fn()
    w.vm.$.setupState.formRef = { submit: submitSpy }
    w.vm.$.setupState.handlePublish()
    expect(w.vm.$.setupState.publishing).toBe(true)
    expect(submitSpy).toHaveBeenCalled()
  })

  it('handleSaveDraft sets publishing=false and submits', async () => {
    const w = shallowMountWithPlugins(Edit)
    await flushPromises()
    const submitSpy = vi.fn()
    w.vm.$.setupState.formRef = { submit: submitSpy }
    w.vm.$.setupState.publishing = true
    w.vm.$.setupState.handleSaveDraft()
    expect(w.vm.$.setupState.publishing).toBe(false)
    expect(submitSpy).toHaveBeenCalled()
  })

  it('handleVersionHistory opens the drawer', () => {
    const w = shallowMountWithPlugins(Edit)
    expect(w.vm.$.setupState.versionHistoryOpen).toBe(false)
    w.vm.$.setupState.handleVersionHistory()
    expect(w.vm.$.setupState.versionHistoryOpen).toBe(true)
  })

  describe('handleFormSubmitted', () => {
    it('bails early if originalFormData is null', async () => {
      const w = shallowMountWithPlugins(Edit)
      w.vm.$.setupState.originalFormData = null
      w.vm.$.setupState.publishing = true
      await w.vm.$.setupState.handleFormSubmitted({ name: 'x' })
      expect(mockUpdateAiModelApi).not.toHaveBeenCalled()
      expect(w.vm.$.setupState.publishing).toBe(false)
    })

    it('bails if no fields have changed', async () => {
      const w = shallowMountWithPlugins(Edit)
      await flushPromises()
      const same = { ...w.vm.$.setupState.formData }
      mockUpdateAiModelApi.mockClear()
      await w.vm.$.setupState.handleFormSubmitted(same)
      expect(mockUpdateAiModelApi).not.toHaveBeenCalled()
    })

    it('strips modelProviderId from payload before sending', async () => {
      const w = shallowMountWithPlugins(Edit)
      await flushPromises()
      const changed = { ...w.vm.$.setupState.formData, modelProviderId: 'mp-2', name: 'newname' }
      await w.vm.$.setupState.handleFormSubmitted(changed)
      await flushPromises()
      const arg = mockUpdateAiModelApi.mock.calls[0][2]
      expect(arg.modelProviderId).toBeUndefined()
      expect(arg.name).toBe('newname')
    })

    it('publishing=true adds versionStatus and routes back to backLink', async () => {
      const w = shallowMountWithPlugins(Edit)
      await flushPromises()
      w.vm.$.setupState.publishing = true
      const changed = { ...w.vm.$.setupState.formData, name: 'newname' }
      await w.vm.$.setupState.handleFormSubmitted(changed)
      await flushPromises()
      const arg = mockUpdateAiModelApi.mock.calls[0][2]
      expect(arg.versionStatus).toBe(1)
      expect(mockPush).toHaveBeenCalled()
    })

    it('non-publishing path reloads agent data', async () => {
      const w = shallowMountWithPlugins(Edit)
      await flushPromises()
      mockGetAiModelApi.mockClear()
      const changed = { ...w.vm.$.setupState.formData, name: 'newname' }
      await w.vm.$.setupState.handleFormSubmitted(changed)
      await flushPromises()
      expect(mockGetAiModelApi).toHaveBeenCalled()
    })

    it('handles update API errors gracefully', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {})
      mockUpdateAiModelApi.mockRejectedValueOnce(new Error('boom'))
      const w = shallowMountWithPlugins(Edit)
      await flushPromises()
      const changed = { ...w.vm.$.setupState.formData, name: 'newname' }
      await w.vm.$.setupState.handleFormSubmitted(changed)
      await flushPromises()
      expect(w.vm.$.setupState.publishing).toBe(false)
    })
  })

  describe('handleAgentTypeSelected', () => {
    it.each([
      ['request_specialist', 'request_specialist_role'],
      ['asset_manager', 'asset_manager_role'],
      ['knowledge_specialist', 'knowledge_specialist_role'],
      ['it_operations', 'it_operations_role'],
    ])('sets role for %s', (value, role) => {
      const w = shallowMountWithPlugins(Edit)
      w.vm.$.setupState.handleAgentTypeSelected({ value })
      expect(w.vm.$.setupState.formData.role).toBe(role)
    })

    it('is a no-op for unknown type', () => {
      const w = shallowMountWithPlugins(Edit)
      const before = w.vm.$.setupState.formData.role
      w.vm.$.setupState.handleAgentTypeSelected({ value: 'unknown' })
      expect(w.vm.$.setupState.formData.role).toBe(before)
    })
  })

  it('handleRestoreVersion reloads agent data', async () => {
    const w = shallowMountWithPlugins(Edit)
    await flushPromises()
    mockGetAiModelApi.mockClear()
    await w.vm.$.setupState.handleRestoreVersion()
    expect(mockGetAiModelApi).toHaveBeenCalled()
  })

  it('handleViewVersion is callable (TODO stub)', () => {
    const w = shallowMountWithPlugins(Edit)
    expect(() => w.vm.$.setupState.handleViewVersion({ id: 1 })).not.toThrow()
  })
})
