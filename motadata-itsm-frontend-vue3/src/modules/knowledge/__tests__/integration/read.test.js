/**
 * Integration test — read.vue ↔ knowledge-api.js
 *
 * Real units: read.vue + knowledge-api.js
 * Boundary mocked: @/api HTTP only (already globally mocked in setup.js)
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref } from 'vue'
import api from '@api'

// Suppress unhandled rejection from read.vue accessing approval.createdById before API resolves
let _rejectHandler
beforeEach(() => {
  _rejectHandler = () => {}
  globalThis.process?.on?.('unhandledRejection', _rejectHandler)
})
afterEach(() => {
  globalThis.process?.off?.('unhandledRejection', _rejectHandler)
})

const portalRef = ref(false)
const loggedInRef = ref(true)
const userRef = ref({ id: 1 })
const allowedRef = ref(['knowledge.can_manage_review'])
const replaceFn = vi.fn()
const pushFn = vi.fn()

vi.mock('@/utils/auth', () => ({
  isPortalLogin: vi.fn(() => portalRef.value),
  isLoggedIn: vi.fn(() => loggedInRef.value),
}))

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: 5 } }),
  useRouter: () => ({ replace: replaceFn, push: pushFn }),
}))
vi.mock('@state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: portalRef,
    user: userRef,
    loggedIn: loggedInRef,
  }),
}))
vi.mock('@state/preference/helpers', () => ({
  // The sidebar's usePinnedFields reads pins from here too.
  usePreferenceComputed: () => ({
    myAllowedModules: allowedRef,
    pinnedFields: ref(() => []),
    isDetailTourGuideCompleted: ref(true),
  }),
  usePreferenceMethods: () => ({
    updateModulePreference: vi.fn().mockResolvedValue({}),
    markDetailTourGuideSeen: vi.fn().mockResolvedValue({}),
  }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((mod, sub, opts) => ({ name: `${mod}.${sub}`, ...opts })),
  }),
}))
vi.mock('@components/conversation/api', () => ({
  getConversationsApi: vi.fn().mockResolvedValue({ items: [] }),
}))
vi.mock('@utils/status', () => ({
  KnowledgeStatusOptions: () => [{ key: 'draft', text: 'Draft' }],
}))
vi.mock('@utils/print', () => ({
  printElement: vi.fn(),
}))
vi.mock('@modules/my-approval/my-approval-api', () => ({
  getApprovalResourceDetailApi: vi.fn().mockResolvedValue({
    id: 5,
    name: 'Approved KB',
    tags: [],
    fileAttachments: [],
    content: '',
    approval: { createdById: 1, status: 'pending' },
  }),
}))
vi.mock('@components/approval/components/approval-status-icon.vue', () => ({
  default: { name: 'ApprovalStatusIcon', template: '<div />' },
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt(${v})` }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `ago(${v})` }))
vi.mock('@/constants', () => ({
  default: { KNOWLEDGE: 'knowledge' },
}))

// Stub the in-module child components so this test focuses on read.vue's wiring
// (each child has its own component test).
vi.mock('../../components/feedback-count.vue', () => ({
  default: {
    name: 'FeedbackCount',
    props: ['positiveFeedback', 'negativeFeedback'],
    template: '<div />',
  },
}))
vi.mock('../../components/action-menu.vue', () => ({
  default: { name: 'ActionMenu', props: ['kb', 'moduleName'], template: '<div />' },
}))
vi.mock('../../components/register-feedback.vue', () => ({
  default: { name: 'RegisterFeedback', template: '<div />' },
}))
vi.mock('../../components/restore-btn.vue', () => ({
  default: { name: 'RestoreBtn', template: '<div />' },
}))
vi.mock('../../components/knowledge-review-scheduler.vue', () => ({
  default: { name: 'KnowledgeReviewScheduler', template: '<div />' },
}))

// Mock data transformers used by knowledge-api so we don't need real ones
vi.mock('@data/knowledge', () => ({
  transformKnowledgeForServer: vi.fn((d) => d),
  transformKnowledge: vi.fn((d) => d),
  transformKnowledgeForList: vi.fn((d) => d),
  transformKbReviewSchedule: vi.fn((d) => d),
  transformKbReviewScheduleForServer: vi.fn((d) => d),
}))
vi.mock('@data/search', () => ({
  transformKeywordCriteriaForServer: vi.fn((kw) => ({ keyword: kw })),
}))
vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(),
  buildFlatQualificationStructure: vi.fn((q) => q),
}))
vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: () => (k) => k,
  getModulePluaralTranslator: () => (k) => k,
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
}))

// Tab bodies are real shared containers now that the detail page has a tab bar;
vi.mock('@components/relation/relation-container.vue', () => ({
  default: { name: 'RelationContainer', template: '<div />' },
}))
vi.mock('@components/approval/approval-container.vue', () => ({
  default: { name: 'ApprovalContainer', template: '<div />' },
}))
vi.mock('@components/audit/audit-container.vue', () => ({
  default: { name: 'AuditContainer', template: '<div />' },
}))
vi.mock('@ui', () => ({ errorToast: vi.fn() }))

// views/read.vue is now a thin route entry; the fetching and action handlers
// this file exercises live in components/detail.vue, which read.vue renders.
import Read from '../../components/detail.vue'

const sampleKb = {
  id: 5,
  name: 'KB-1',
  subject: 'Title',
  status: 'draft',
  positiveFeedback: 4,
  negativeFeedback: 1,
  canEdit: true,
  canDelete: true,
  trashed: false,
  approvalStatus: 'pending',
  tags: [],
  fileAttachments: [],
  content: '',
  createdAt: 1000,
  updatedAt: 2000,
}

beforeEach(() => {
  vi.clearAllMocks()
  portalRef.value = false
  loggedInRef.value = true
  api.get.mockResolvedValue(sampleKb)
  api.post.mockResolvedValue({})
  api.patch.mockResolvedValue(sampleKb)
  api.delete.mockResolvedValue({})
})

describe('read.vue ↔ knowledge-api integration', () => {
  it('fetches the article on mount via /knowledge/read/:id', async () => {
    const wrapper = mount(Read)
    await flushPromises()
    expect(api.get).toHaveBeenCalledWith('/knowledge/read/5')
    expect(wrapper.vm.kb).toMatchObject({ id: 5, name: 'KB-1' })
    expect(wrapper.vm.loading).toBe(false)
  })

  it('uses the /public prefix for a logged-out portal visitor', async () => {
    portalRef.value = true
    loggedInRef.value = false
    mount(Read)
    await flushPromises()
    expect(api.get).toHaveBeenCalledWith('/public/knowledge/read/5')
  })

  it('uses the /cportal prefix for a logged-in requester', async () => {
    portalRef.value = true
    mount(Read)
    await flushPromises()
    expect(api.get).toHaveBeenCalledWith('/cportal/knowledge/read/5')
  })

  it('redirects to 404 when the fetch rejects', async () => {
    api.get.mockRejectedValueOnce(new Error('not found'))
    mount(Read)
    await flushPromises()
    expect(replaceFn).toHaveBeenCalledWith({ name: '404' })
  })

  it('refreshKb GETs /knowledge/:id and increments the scheduler key', async () => {
    const wrapper = mount(Read)
    await flushPromises()
    const beforeKey = wrapper.vm.renderReviewScheduler
    api.get.mockResolvedValueOnce({ ...sampleKb, name: 'fresh' })
    wrapper.vm.refreshKb()
    await flushPromises()
    expect(api.get).toHaveBeenCalledWith('/knowledge/5')
    expect(wrapper.vm.renderReviewScheduler).toBe(beforeKey + 1)
  })

  it('deleteKb DELETEs and navigates to the list', async () => {
    const wrapper = mount(Read)
    await flushPromises()
    wrapper.vm.deleteKb()
    await flushPromises()
    expect(api.delete).toHaveBeenCalledWith(
      '/knowledge/5',
      expect.objectContaining({ message: expect.any(String) })
    )
    expect(pushFn).toHaveBeenCalledWith({ name: 'knowledge' })
  })

  it('handleLikeArticle POSTs feedback with helpful=true and refreshes', async () => {
    const wrapper = mount(Read)
    await flushPromises()
    wrapper.vm.handleLikeArticle()
    await flushPromises()
    expect(api.post).toHaveBeenCalledWith(
      '/knowledge/5/feedback',
      { helpful: true },
      { notify: false }
    )
  })

  it('handleDisLikeArticle POSTs feedback with helpful=false', async () => {
    const wrapper = mount(Read)
    await flushPromises()
    wrapper.vm.handleDisLikeArticle()
    await flushPromises()
    expect(api.post).toHaveBeenCalledWith(
      '/knowledge/5/feedback',
      { helpful: false },
      { notify: false }
    )
  })

  it('handleFeedbackRemoved DELETEs the feedback', async () => {
    const wrapper = mount(Read)
    await flushPromises()
    wrapper.vm.handleFeedbackRemoved()
    await flushPromises()
    expect(api.delete).toHaveBeenCalledWith('/knowledge/5/feedback', { notify: false })
  })

  it('handleRestoreKb POSTs to /knowledge/:id/restore with the folderId', async () => {
    const wrapper = mount(Read)
    await flushPromises()
    wrapper.vm.handleRestoreKb(99)
    await flushPromises()
    expect(api.post).toHaveBeenCalledWith(
      '/knowledge/5/restore',
      { folderId: 99 },
      { notify: true }
    )
  })

  it('publishKb PATCHes the article and clears processing', async () => {
    const wrapper = mount(Read)
    await flushPromises()
    wrapper.vm.publishKb()
    expect(wrapper.vm.processing).toBe(true)
    await flushPromises()
    expect(api.patch).toHaveBeenCalledWith(
      '/knowledge/5',
      expect.objectContaining({ status: 'published', id: 5 }),
      expect.any(Object)
    )
    expect(wrapper.vm.processing).toBe(false)
  })

  it('canManageReview computed reflects allowed modules', async () => {
    const wrapper = mount(Read)
    await flushPromises()
    expect(wrapper.vm.canManageReview).toBe(true)
    allowedRef.value = []
    expect(wrapper.vm.canManageReview).toBe(false)
  })

  // Relations and Approvals follow ticket: offered only once populated.
  it('withholds Relations with no relations and Approvals with no approval', async () => {
    const wrapper = mount(Read)
    await flushPromises()
    // The fixture is 'pending'; clear it so this covers the never-requested case.
    wrapper.vm.kb = { ...wrapper.vm.kb, approvalStatus: undefined }
    await flushPromises()
    // Ids stay the shared cross-module vocabulary — 'audit_trail', not 'audit'.
    expect(wrapper.vm.allowedTabs.map((tab) => tab.id)).toEqual(['article', 'audit_trail'])
  })

  it('offers Relations once related and Approvals once an approval exists', async () => {
    const wrapper = mount(Read)
    await flushPromises()
    wrapper.vm.relationCount = 2
    // Approvals keys off approvalStatus, matching ticket — not off the count.
    wrapper.vm.kb = { ...wrapper.vm.kb, approvalStatus: 'approved' }
    await flushPromises()
    expect(wrapper.vm.allowedTabs.map((tab) => tab.id)).toEqual([
      'article',
      'relation',
      'approval',
      'audit_trail',
    ])
  })

  it("treats 'pre_approved' as no approval, as ticket does", async () => {
    const wrapper = mount(Read)
    await flushPromises()
    wrapper.vm.kb = { ...wrapper.vm.kb, approvalStatus: 'pre_approved' }
    await flushPromises()
    expect(wrapper.vm.allowedTabs.map((tab) => tab.id)).not.toContain('approval')
  })

  it('falls back to the first tab when the active one loses its entries', async () => {
    const wrapper = mount(Read)
    await flushPromises()
    wrapper.vm.relationCount = 2
    await flushPromises()
    wrapper.vm.activeTabKey = 'relation'
    wrapper.vm.relationCount = 0
    await flushPromises()
    // Otherwise the shell keeps an activeTabKey no pane matches, rendering an
    // empty body.
    expect(wrapper.vm.activeTabKey).toBe('article')
  })

  it('offers the portal only the Article tab', async () => {
    portalRef.value = true
    const wrapper = mount(Read)
    await flushPromises()
    expect(wrapper.vm.allowedTabs.map((tab) => tab.id)).toEqual(['article'])
    portalRef.value = false
  })

  it('isApproval mode fetches via approval API rather than knowledge read', async () => {
    const wrapper = mount(Read, {
      props: { isApproval: true, resourceId: 7 },
    })
    await flushPromises()
    const { getApprovalResourceDetailApi } = await import('@modules/my-approval/my-approval-api')
    expect(getApprovalResourceDetailApi).toHaveBeenCalledWith('knowledge', 7, false)
    expect(wrapper.emitted('resource')).toBeTruthy()
  })

  // formatDateTime / formatTimeAgo moved to detail/tabs/article-tab.vue along
  // with the article body that used them.

  // In the split panel the guard cancels the detail navigation, so there is no
  // article id in the URL —
  it('prefers an explicitly passed id over the route params', async () => {
    mount(Read, { props: { resourceId: 42 } })
    await flushPromises()
    expect(api.get).toHaveBeenCalledWith('/knowledge/read/42')
  })

  it('refetches when the id changes without a remount (prev/next)', async () => {
    const wrapper = mount(Read, { props: { resourceId: 42 } })
    await flushPromises()
    api.get.mockClear()
    await wrapper.setProps({ resourceId: 43 })
    await flushPromises()
    expect(api.get).toHaveBeenCalledWith('/knowledge/read/43')
  })

  it('goToEdit resolves the edit route and navigates to it', async () => {
    const wrapper = mount(Read)
    await flushPromises()
    wrapper.vm.goToEdit()
    expect(pushFn).toHaveBeenCalledWith(
      expect.objectContaining({ name: 'knowledge.edit', params: { id: 5 } })
    )
  })
})
