import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ successToast: vi.fn(), errorToast: vi.fn() }),
}))

const mockGetModuleRoute = vi.fn((mod, sub, args) => ({ name: mod, ...(args || {}) }))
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
    useRoute: () => ({ params: { id: 7 }, query: {} }),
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

vi.mock('../../../components/create-team-form.vue', () => ({
  default: { name: 'CreateTeamForm', template: '<div />', props: ['modelValue'], emits: ['submit'] },
}))
vi.mock('../../../components/agent-builder-chat.vue', () => ({
  default: { name: 'AgentBuilderChat', template: '<div />', props: ['modelValue'] },
}))
vi.mock('../../../components/version-history-drawer.vue', () => ({
  default: { name: 'VersionHistoryDrawer', template: '<div />', props: ['open', 'moduleName', 'agentUuid'], emits: ['view', 'restore', 'update:open'] },
}))
vi.mock('@/constants', () => ({ default: { AI_TEAM: 'ai_team' } }))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import EditTeam from '../edit-team.vue'

const fullTeamData = {
  id: 7,
  uuid: 'uuid-7',
  name: 'My Team',
  description: 'Team Desc',
  members: [{ id: 1 }, { id: 2 }],
  aiKnowledgeRetrievalConfig: { aiKnowledgeSetIds: [3], topK: 9, vectorScore: 0.5 },
  suggestedActions: [{ title: 'A' }, { title: 'B', guid: 'g2' }],
  versionStatus: 'draft',
  canDelete: true,
}

describe('views/ai-studio/edit-team.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetAiModelApi.mockResolvedValue(fullTeamData)
    mockUpdateAiModelApi.mockResolvedValue({})
  })

  it('mounts', async () => {
    const w = shallowMountWithPlugins(EditTeam)
    expect(w.exists()).toBe(true)
    await flushPromises()
  })

  it('loadTeamData populates formData on mount', async () => {
    const w = shallowMountWithPlugins(EditTeam)
    await flushPromises()
    expect(mockGetAiModelApi).toHaveBeenCalledWith('ai_team', 7)
    expect(w.vm.$.setupState.formData.name).toBe('My Team')
    expect(w.vm.$.setupState.formData.members).toHaveLength(2)
    expect(w.vm.$.setupState.teamUuid).toBe('uuid-7')
    expect(w.vm.$.setupState.loading).toBe(false)
  })

  it('isOobTeam is true when canDelete is false', async () => {
    mockGetAiModelApi.mockResolvedValueOnce({ ...fullTeamData, canDelete: false })
    const w = shallowMountWithPlugins(EditTeam)
    await flushPromises()
    expect(w.vm.$.setupState.isOobTeam).toBe(true)
  })

  it('loadTeamData redirects to 404 on error', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mockGetAiModelApi.mockRejectedValueOnce(new Error('no'))
    shallowMountWithPlugins(EditTeam)
    await flushPromises()
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('backLink computed returns ai-studio with tab=teams', () => {
    shallowMountWithPlugins(EditTeam)
    expect(mockGetModuleRoute).toHaveBeenCalledWith('ai-studio', '', { query: { tab: 'teams' } })
  })

  it('mapTransformedDataToFormData assigns guid to suggestedActions when missing', async () => {
    const w = shallowMountWithPlugins(EditTeam)
    await flushPromises()
    const actions = w.vm.$.setupState.formData.suggestedActions
    expect(actions[0].guid).toBe('gen-id')
    expect(actions[1].guid).toBe('g2')
  })

  it('hasFormChanges returns false before data loaded', () => {
    const w = shallowMountWithPlugins(EditTeam)
    w.vm.$.setupState.originalFormData = null
    expect(w.vm.$.setupState.hasFormChanges).toBe(false)
  })

  it('hasFormChanges becomes true after edits', async () => {
    const w = shallowMountWithPlugins(EditTeam)
    await flushPromises()
    w.vm.$.setupState.formData.name = 'Renamed'
    expect(w.vm.$.setupState.hasFormChanges).toBe(true)
  })

  it('showPublishButton is false when team already published', async () => {
    mockGetAiModelApi.mockResolvedValueOnce({ ...fullTeamData, versionStatus: 'published' })
    const w = shallowMountWithPlugins(EditTeam)
    await flushPromises()
    expect(w.vm.$.setupState.showPublishButton).toBe(false)
  })

  it('handlePublish sets publishing=true and submits', async () => {
    const w = shallowMountWithPlugins(EditTeam)
    await flushPromises()
    const submitSpy = vi.fn()
    w.vm.$.setupState.formRef = { submit: submitSpy }
    w.vm.$.setupState.handlePublish()
    expect(w.vm.$.setupState.publishing).toBe(true)
    expect(submitSpy).toHaveBeenCalled()
  })

  it('handleSaveDraft sets publishing=false and submits', async () => {
    const w = shallowMountWithPlugins(EditTeam)
    await flushPromises()
    const submitSpy = vi.fn()
    w.vm.$.setupState.formRef = { submit: submitSpy }
    w.vm.$.setupState.publishing = true
    w.vm.$.setupState.handleSaveDraft()
    expect(w.vm.$.setupState.publishing).toBe(false)
    expect(submitSpy).toHaveBeenCalled()
  })

  it('handleVersionHistory opens drawer', () => {
    const w = shallowMountWithPlugins(EditTeam)
    w.vm.$.setupState.handleVersionHistory()
    expect(w.vm.$.setupState.versionHistoryOpen).toBe(true)
  })

  describe('handleFormSubmitted', () => {
    it('bails when originalFormData null', async () => {
      const w = shallowMountWithPlugins(EditTeam)
      w.vm.$.setupState.originalFormData = null
      w.vm.$.setupState.publishing = true
      await w.vm.$.setupState.handleFormSubmitted({ name: 'x' })
      expect(mockUpdateAiModelApi).not.toHaveBeenCalled()
      expect(w.vm.$.setupState.publishing).toBe(false)
    })

    it('bails when nothing changed', async () => {
      const w = shallowMountWithPlugins(EditTeam)
      await flushPromises()
      mockUpdateAiModelApi.mockClear()
      await w.vm.$.setupState.handleFormSubmitted({ ...w.vm.$.setupState.formData })
      expect(mockUpdateAiModelApi).not.toHaveBeenCalled()
    })

    it('publish path adds versionStatus and routes to backLink', async () => {
      const w = shallowMountWithPlugins(EditTeam)
      await flushPromises()
      w.vm.$.setupState.publishing = true
      await w.vm.$.setupState.handleFormSubmitted({ ...w.vm.$.setupState.formData, name: 'New' })
      await flushPromises()
      const arg = mockUpdateAiModelApi.mock.calls[0][2]
      expect(arg.versionStatus).toBe(1)
      expect(mockPush).toHaveBeenCalled()
    })

    it('non-publish path reloads team data', async () => {
      const w = shallowMountWithPlugins(EditTeam)
      await flushPromises()
      mockGetAiModelApi.mockClear()
      await w.vm.$.setupState.handleFormSubmitted({ ...w.vm.$.setupState.formData, name: 'New2' })
      await flushPromises()
      expect(mockGetAiModelApi).toHaveBeenCalled()
    })

    it('handles update API errors gracefully', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {})
      mockUpdateAiModelApi.mockRejectedValueOnce(new Error('boom'))
      const w = shallowMountWithPlugins(EditTeam)
      await flushPromises()
      await w.vm.$.setupState.handleFormSubmitted({ ...w.vm.$.setupState.formData, name: 'X' })
      await flushPromises()
      expect(w.vm.$.setupState.publishing).toBe(false)
    })
  })

  it('handleRestoreVersion reloads team data', async () => {
    const w = shallowMountWithPlugins(EditTeam)
    await flushPromises()
    mockGetAiModelApi.mockClear()
    await w.vm.$.setupState.handleRestoreVersion()
    expect(mockGetAiModelApi).toHaveBeenCalled()
  })

  it('handleViewVersion is callable (TODO stub)', () => {
    const w = shallowMountWithPlugins(EditTeam)
    expect(() => w.vm.$.setupState.handleViewVersion({ id: 1 })).not.toThrow()
  })

  it('handleTeamTypeSelected is callable (TODO stub)', () => {
    const w = shallowMountWithPlugins(EditTeam)
    expect(() => w.vm.$.setupState.handleTeamTypeSelected({ value: 'x' })).not.toThrow()
  })
})
