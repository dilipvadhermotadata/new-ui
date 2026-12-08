import { describe, it, expect, vi, beforeEach } from 'vitest'
import { flushPromises } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

const mockGetModuleRoute = vi.fn((mod, sub, args) => ({ name: sub ? `${mod}.${sub}` : mod, ...(args || {}) }))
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
    useRoute: () => ({ params: { id: 13 }, query: {} }),
  }
})

vi.mock('@/utils/id', () => ({ generateId: vi.fn(() => 'gen-id') }))
vi.mock('@/constants', () => ({ default: { AI_TEAM: 'ai_team' } }))

vi.mock('../../../components/create-team-form.vue', () => ({
  default: { name: 'CreateTeamForm', template: '<div />', props: ['modelValue', 'readonly'] },
}))
vi.mock('../../../components/version-history-drawer.vue', () => ({
  default: { name: 'VersionHistoryDrawer', template: '<div />', props: ['open', 'moduleName', 'agentUuid'], emits: ['view', 'restore', 'update:open'] },
}))

import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import ViewTeam from '../view-team.vue'

describe('views/ai-studio/view-team.vue', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetAiModelApi.mockResolvedValue({
      id: 13,
      uuid: 'uuid-13',
      name: 'My Team',
      members: [{ id: 1 }],
      suggestedActions: [{ title: 'X' }, { title: 'Y', guid: 'preset' }],
      versionStatus: 'draft',
    })
  })

  it('mounts', async () => {
    const w = shallowMountWithPlugins(ViewTeam)
    expect(w.exists()).toBe(true)
    await flushPromises()
  })

  it('loads team data on mount and populates formData', async () => {
    const w = shallowMountWithPlugins(ViewTeam)
    await flushPromises()
    expect(mockGetAiModelApi).toHaveBeenCalledWith('ai_team', 13)
    expect(w.vm.$.setupState.formData.name).toBe('My Team')
    expect(w.vm.$.setupState.formData.members).toEqual([{ id: 1 }])
    expect(w.vm.$.setupState.teamUuid).toBe('uuid-13')
    expect(w.vm.$.setupState.loading).toBe(false)
  })

  it('mapTransformedDataToFormData assigns guid to suggestedActions when missing', async () => {
    const w = shallowMountWithPlugins(ViewTeam)
    await flushPromises()
    const actions = w.vm.$.setupState.formData.suggestedActions
    expect(actions[0].guid).toBe('gen-id')
    expect(actions[1].guid).toBe('preset')
  })

  it('redirects to 404 when API rejects', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mockGetAiModelApi.mockRejectedValueOnce(new Error('no'))
    shallowMountWithPlugins(ViewTeam)
    await flushPromises()
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  it('backLink computed returns ai-studio with tab=teams', () => {
    shallowMountWithPlugins(ViewTeam)
    expect(mockGetModuleRoute).toHaveBeenCalledWith('ai-studio', '', { query: { tab: 'teams' } })
  })

  it('handleEdit navigates to edit-team route', () => {
    const w = shallowMountWithPlugins(ViewTeam)
    w.vm.$.setupState.handleEdit()
    expect(mockGetModuleRoute).toHaveBeenCalledWith('ai-studio', 'edit-team', { params: { id: 13 } })
    expect(mockPush).toHaveBeenCalled()
  })

  it('handleVersionHistory opens the drawer', () => {
    const w = shallowMountWithPlugins(ViewTeam)
    expect(w.vm.$.setupState.versionHistoryOpen).toBe(false)
    w.vm.$.setupState.handleVersionHistory()
    expect(w.vm.$.setupState.versionHistoryOpen).toBe(true)
  })

  it('handleRestoreVersion reloads team data without showing loader', async () => {
    const w = shallowMountWithPlugins(ViewTeam)
    await flushPromises()
    mockGetAiModelApi.mockClear()
    await w.vm.$.setupState.handleRestoreVersion()
    expect(mockGetAiModelApi).toHaveBeenCalled()
  })

  it('handleViewVersion is callable (TODO stub)', () => {
    const w = shallowMountWithPlugins(ViewTeam)
    expect(() => w.vm.$.setupState.handleViewVersion()).not.toThrow()
  })
})
