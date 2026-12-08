/**
 * Test type: Component
 * Covers: modules/knowledge/components/detail.vue — the split-view tab hover card
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { ref } from 'vue'

// The author name resolves through the user cache; a settable ref stands in
// for it so the map can be driven before and after the user has loaded.
const { authorName } = vi.hoisted(() => ({ authorName: { value: null } }))

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: 1 }, query: {} }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: ref(false),
    loggedIn: ref(false),
    user: ref({ id: 1 }),
  }),
}))
vi.mock('@state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: ref([]) }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: vi.fn(() => ({ name: 'knowledge' })) }),
}))
vi.mock('@/composables/useCachedUserName', () => ({
  useCachedUserName: vi.fn(() => authorName),
}))
vi.mock('@components/conversation/api', () => ({
  getConversationsApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('@components/relation/relation-api', () => ({
  getRelationCountApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@components/approval/approval-api', () => ({
  getResourceApprovalsApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('@modules/my-approval/my-approval-api', () => ({
  getApprovalResourceDetailApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@utils/print', () => ({ printElement: vi.fn() }))
vi.mock('../../knowledge-api', () => ({
  readKnowledgeApi: vi.fn().mockResolvedValue({}),
  removeKnowledgeApi: vi.fn().mockResolvedValue({}),
  registerKnowledgeFeedbackApi: vi.fn().mockResolvedValue({}),
  removeKnowledgeFeedbackApi: vi.fn().mockResolvedValue({}),
  getKnowledgeApi: vi.fn().mockResolvedValue({ id: 1, subject: 'Reset a password', owner: 42 }),
  restoreKnowledgeApi: vi.fn().mockResolvedValue({}),
  updateKnowledgeApi: vi.fn().mockResolvedValue({}),
  getKbReviewScheduleApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('@components/relation/relation-container.vue', () => ({
  default: { name: 'RelationContainer', template: '<div />' },
}))
vi.mock('@components/approval/approval-container.vue', () => ({
  default: { name: 'ApprovalContainer', template: '<div />' },
}))
vi.mock('@components/audit/audit-container.vue', () => ({
  default: { name: 'AuditContainer', template: '<div />' },
}))
vi.mock('../action-menu.vue', () => ({ default: { name: 'ActionMenu', template: '<div />' } }))
vi.mock('../restore-btn.vue', () => ({ default: { name: 'RestoreBtn', template: '<div />' } }))
vi.mock('../knowledge-review-scheduler.vue', () => ({
  default: { name: 'KnowledgeReviewScheduler', template: '<div />' },
}))
vi.mock('../detail/detail-v2.vue', () => ({ default: { name: 'DetailV2', template: '<div />' } }))
vi.mock('../detail/portal-article.vue', () => ({
  default: { name: 'PortalArticle', template: '<div />' },
}))
vi.mock('../detail/tabs/article-tab.vue', () => ({
  default: { name: 'ArticleTab', template: '<div />' },
}))

// Captures the hover-card map the detail registers, so it can be driven with a
// record directly instead of through the open-panels store.
vi.mock('@/composables/usePanelTabInfo', () => ({ usePanelTabInfo: vi.fn() }))
import { usePanelTabInfo } from '@/composables/usePanelTabInfo'
import { useCachedUserName } from '@/composables/useCachedUserName'
const panelMeta = (record) => usePanelTabInfo.mock.calls.at(-1)[2](record).meta

import Detail from '../detail.vue'

const mountDetail = () => shallowMount(Detail, { props: { id: 1 } })

describe('KnowledgeDetail — split-view tab meta', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    authorName.value = null
  })

  it('resolves the author through the user cache from the article owner', () => {
    mountDetail()
    const [idGetter] = useCachedUserName.mock.calls.at(-1)
    expect(idGetter()).toBeUndefined()
    expect(usePanelTabInfo.mock.calls.at(-1)[0]).toBe('knowledge')
  })

  it('publishes author, folder and read count once the author name is known', () => {
    mountDetail()
    authorName.value = 'Ravi Shah'
    expect(panelMeta({ id: 1, folderName: 'HR Policies', totalRead: 12 }).entries).toEqual([
      { key: 'author', label: 'Ravi Shah', user: true },
      { key: 'folder', prefix: 'folder', label: 'HR Policies' },
      { key: 'reads', prefix: 'total_read', label: '12' },
    ])
  })

  it('always states the read count, as zero when the article has none', () => {
    mountDetail()
    expect(panelMeta({ id: 1 }).entries).toEqual([
      { key: 'reads', prefix: 'total_read', label: '0' },
    ])
  })
})
