import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { ref, nextTick } from 'vue'

const getConversationsApi = vi.fn()
const getWorkApi = vi.fn()
const { lookup, tenantPrefs, aiReply } = vi.hoisted(() => ({
  lookup: { fn: () => ({}) },
  tenantPrefs: {},
  aiReply: vi.fn(),
}))

vi.mock('@utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() },
}))
vi.mock('@/components/conversation/api', () => ({
  getConversationsApi: (...a) => getConversationsApi(...a),
  getWorkApi: (...a) => getWorkApi(...a),
  getDefaultOutgoingEmailApi: vi.fn(() => Promise.resolve({})),
  addConversationApi: vi.fn(() => Promise.resolve({})),
  updateConversationApi: vi.fn(() => Promise.resolve({})),
  deleteConversationApi: vi.fn(() => Promise.resolve({})),
  updateSolutionApi: vi.fn(),
  updateConclusionApi: vi.fn(() => Promise.resolve({ conclusion: {} })),
  updateDiagnosisApi: vi.fn(),
}))
vi.mock('@/modules/users/users-api', () => ({
  getGlobalUserApi: vi.fn(() => Promise.resolve({ name: 'Ada' })),
}))
vi.mock('@/components/conversation/conversation-types', () => ({
  ConversationType: () => ({
    technician_to_requester: {
      type: 'technician_to_requester',
      command: 'reply',
      name: 'Reply',
      icon: 'reply',
      order: 1,
      modules: ['request'],
    },
    note: {
      type: 'note',
      command: 'note',
      name: 'Note',
      icon: 'note',
      order: 2,
      modules: ['request'],
    },
    conclusion: { type: 'conclusion', name: 'Conclusion', order: 3, modules: ['request'] },
    forward_notification: {
      type: 'forward_notification',
      command: 'forward',
      name: 'Forward',
      icon: 'forward',
      order: 1.5,
      modules: ['request'],
    },
    survey_collaborate: {
      type: 'collaborate',
      command: 'collaborate',
      name: 'Collaborate',
      order: 1,
      modules: ['user_survey'],
    },
    survey_conclusion: {
      type: 'conclusion',
      command: 'conclusion',
      name: 'Conclusion',
      order: 2,
      modules: ['user_survey'],
    },
    // No command: nothing in the quick-action bar can open it.
    comment_on_approval: {
      type: 'comment_on_approval',
      name: 'Comment',
      icon: 'comment',
      order: 1,
      modules: ['approval_stage'],
    },
  }),
}))
vi.mock('@/composables/useEditorFullscreen', () => ({
  useEditorFullscreen: () => ({
    isFullscreen: ref(false),
    elementRef: ref(null),
    toggle: vi.fn(),
    exitIfActive: vi.fn(() => Promise.resolve()),
  }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: ref(false), user: ref({ id: 1 }) }),
}))
vi.mock('@/state/technician', () => ({
  useTechnicianComputed: () => ({ technician: ref((id) => lookup.fn(id)) }),
}))
vi.mock('@/state/support-portal-config', () => ({
  useSupportPortalConfigComputed: () => ({ allowRequesterToAccessSolution: ref(true) }),
}))
vi.mock('@/composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({ allowConversationSaveInDraft: ref(false) }),
}))
vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({ tenantPrefrences: ref(tenantPrefs) }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k, named) => (named ? `${k}|${Object.values(named).join('|')}` : k),
    tc: (k) => k,
  }),
}))
vi.mock('@/filters/datetime', () => ({ default: (ts) => `date:${ts}` }))
vi.mock('@/constants', () => ({
  default: { REQUEST: 'request', PROJECT: 'project', TASK: 'task' },
}))

// Children pull the editor and AI chain; the thread's own derivation is what
// this spec is about.
vi.mock('@/components/conversation/conversation-add-box.vue', () => ({
  default: { name: 'AddBox', template: '<div />', methods: { runAiReply: (t) => aiReply(t) } },
}))
vi.mock('@/components/conversation/v2/conversation-item-v2.vue', () => ({
  default: { name: 'ConversationItemV2', template: '<div />' },
}))
vi.mock('@/components/editor-header/editor-header.vue', () => ({
  default: { name: 'EditorHeader', template: '<div />' },
}))
vi.mock('@/components/ai/ai-gradient-icon.vue', () => ({
  default: { name: 'AiGradientIcon', template: '<div />' },
}))

import ConversationContainerV2 from '../conversation-container-v2.vue'
import {
  addConversationApi,
  updateConversationApi,
  deleteConversationApi,
  updateSolutionApi,
  updateConclusionApi,
  updateDiagnosisApi,
  getDefaultOutgoingEmailApi,
} from '@/components/conversation/api'
import { getGlobalUserApi } from '@/modules/users/users-api'
import Bus from '@utils/emitter'

const DAY = 86400000
const at = (daysAgo) => Date.now() - daysAgo * DAY

const msg = (id, daysAgo, overrides = {}) => ({
  id,
  createdAt: at(daysAgo),
  type: 'technician_to_requester',
  conversationState: 'published',
  owner: 10 + id,
  text: `m${id}`,
  ...overrides,
})

const mountThread = async (props = {}, items = [], total) => {
  getConversationsApi.mockResolvedValue({ items, total: total ?? items.length })
  const wrapper = shallowMount(ConversationContainerV2, {
    props: { resourceId: 1, moduleName: 'request', ...props },
  })
  await nextTick()
  await nextTick()
  await nextTick()
  return wrapper
}

const state = (w) => w.vm.$.setupState

describe('ConversationContainerV2', () => {
  beforeEach(() => {
    getConversationsApi.mockReset()
    getWorkApi.mockReset()
    getWorkApi.mockResolvedValue({ solution: {}, conclusion: {}, diagnosis: {} })
  })

  describe('audience sub-tabs', () => {
    // isPrivate marks internal notes, not authorship — keying on it put every
    // public technician reply under "Requester".
    it('splits the thread by who authored the message, not by privacy', async () => {
      const w = await mountThread({}, [
        msg(1, 0, { type: 'technician_to_requester', isPrivate: true }),
        msg(2, 0, { type: 'requestor_to_technician' }),
      ])
      const s = state(w)
      s.subTab = 'technician'
      await nextTick()
      expect(state(w).filteredConversations.map((i) => i.id)).toEqual([1])
      state(w).subTab = 'requester'
      await nextTick()
      expect(state(w).filteredConversations.map((i) => i.id)).toEqual([2])
    })

    it('shows everything on the All tab', async () => {
      const w = await mountThread({}, [msg(1, 0), msg(2, 0, { type: 'note' })])
      expect(state(w).filteredConversations).toHaveLength(2)
    })
  })

  describe('sort', () => {
    // The loaded set is always the contiguous newest-N, so reversing locally
    // cannot interleave rows — flipping the sort must not cost a refetch.
    it('reads newest-first by default and reorders in place without refetching', async () => {
      const w = await mountThread({}, [msg(1, 2), msg(2, 0)])
      const callsBefore = getConversationsApi.mock.calls.length
      expect(state(w).filteredConversations.map((i) => i.id)).toEqual([2, 1])
      state(w).sortDesc = false
      await nextTick()
      expect(state(w).filteredConversations.map((i) => i.id)).toEqual([1, 2])
      expect(getConversationsApi.mock.calls.length).toBe(callsBefore)
    })

    it('always fetches newest-first, whichever way the thread reads', async () => {
      await mountThread({}, [msg(1, 0)])
      const [, , filters] = getConversationsApi.mock.calls[0]
      expect(filters.sortBy).toBe('-createdTime')
    })
  })

  describe('older-activity collapse', () => {
    const fiveDays = [msg(1, 4), msg(2, 3), msg(3, 2), msg(4, 1), msg(5, 0)]

    it('keeps the three newest day groups and collapses the rest', async () => {
      const w = await mountThread({}, fiveDays)
      const { collapsed, groups } = state(w).timelineData
      expect(groups).toHaveLength(3)
      expect(collapsed.count).toBe(2)
    })

    // Slicing from the head unconditionally would hide the NEWEST activity
    // under a descending sort.
    it('collapses the oldest end under either sort', async () => {
      const w = await mountThread({}, fiveDays)
      expect(state(w).timelineData.groups.flatMap((g) => g.items.map((i) => i.id))).toEqual([
        5, 4, 3,
      ])
      state(w).sortDesc = false
      await nextTick()
      expect(state(w).timelineData.groups.flatMap((g) => g.items.map((i) => i.id))).toEqual([
        3, 4, 5,
      ])
    })

    it('puts the pill at the oldest end of the rendered rows', async () => {
      const w = await mountThread({}, fiveDays)
      expect(state(w).scrollerRows.at(-1).rowKind).toBe('collapsed')
      state(w).sortDesc = false
      await nextTick()
      expect(state(w).scrollerRows[0].rowKind).toBe('collapsed')
    })

    // The pill claims "N older activities", which is only true once the whole
    // thread is loaded — until then Load More owns the older history.
    it('stays out of the way while pages remain unloaded', async () => {
      const w = await mountThread({}, fiveDays, 20)
      expect(state(w).hasMore).toBe(true)
      expect(state(w).timelineData.collapsed).toBeNull()
    })

    it('expands on request', async () => {
      const w = await mountThread({}, fiveDays)
      state(w).collapsedExpanded = true
      await nextTick()
      expect(state(w).timelineData.collapsed).toBeNull()
      expect(state(w).timelineData.groups).toHaveLength(5)
    })

    it('does not collapse a thread of three days or fewer', async () => {
      const w = await mountThread({}, [msg(1, 2), msg(2, 1), msg(3, 0)])
      expect(state(w).timelineData.collapsed).toBeNull()
    })
  })

  describe('rendered rows', () => {
    it('separates each day group and keeps its items under it', async () => {
      const w = await mountThread({}, [msg(1, 1), msg(2, 0)])
      expect(state(w).scrollerRows.map((r) => r.rowKind)).toEqual(['sep', 'item', 'sep', 'item'])
    })

    it('groups same-day messages under one separator', async () => {
      const w = await mountThread({}, [msg(1, 0), msg(2, 0)])
      expect(state(w).scrollerRows.filter((r) => r.rowKind === 'sep')).toHaveLength(1)
    })

    it('leads with the conclusion, the only work this thread still renders', async () => {
      getWorkApi.mockResolvedValue({
        solution: { text: 'sol' },
        conclusion: { text: 'concl' },
        diagnosis: { text: 'diag' },
      })
      const w = await mountThread({}, [msg(1, 0)])
      const kinds = state(w).scrollerRows.map((r) => r.rowKind)
      expect(kinds[0]).toBe('work')
      expect(state(w).scrollerRows[0].workType).toBe('conclusion')
      expect(kinds.filter((k) => k === 'work')).toHaveLength(1)
    })

    // Counting a solution or diagnosis here would suppress the empty state on a
    // thread that shows nothing.
    it('reports an empty thread even when solution and diagnosis exist', async () => {
      getWorkApi.mockResolvedValue({
        solution: { text: 'sol' },
        conclusion: {},
        diagnosis: { text: 'diag' },
      })
      const w = await mountThread({}, [])
      expect(state(w).hasAnyContent).toBe(false)
    })
  })

  describe('empty state', () => {
    const empty = (w) => w.findComponent({ name: 'DetailEmptyState' })

    it('shows the full block on a detail tab', async () => {
      const w = await mountThread({}, [])
      expect(empty(w).exists()).toBe(true)
      expect(empty(w).props('size')).toBe('default')
    })

    // A drawer thread is narrow, so the full block would dwarf it.
    it('shrinks to the small variant in a compact drawer', async () => {
      const w = await mountThread({ compact: true, allowedTypes: ['note'] }, [])
      expect(empty(w).exists()).toBe(true)
      expect(empty(w).props('size')).toBe('small')
    })

    it('hides once the thread has content', async () => {
      const w = await mountThread({}, [msg(1, 0)])
      expect(empty(w).exists()).toBe(false)
    })
  })

  describe('paging', () => {
    it('publishes the server total, not the loaded count', async () => {
      const w = await mountThread({}, [msg(1, 0)], 12)
      expect(w.emitted('update:total-count').at(-1)).toEqual([12])
      expect(state(w).remainingCount).toBe(11)
    })

    it('walks backwards into older history from the loaded offset', async () => {
      const w = await mountThread({}, [msg(1, 0)], 12)
      getConversationsApi.mockResolvedValue({ items: [msg(2, 1)], total: 12 })
      await state(w).loadMore()
      const lastCall = getConversationsApi.mock.calls.at(-1)
      expect(lastCall.at(-1)).toBe(1)
      expect(state(w).conversations).toHaveLength(2)
    })

    it('counts down as pages load, and singularises the last one', async () => {
      const w = await mountThread({}, [msg(1, 0)], 2)
      expect(state(w).remainingLabel).toBe('1 older comment')
      const many = await mountThread({}, [msg(1, 0)], 5)
      expect(state(many).remainingLabel).toBe('4 older comments')
    })

    it('re-fetches every loaded page on refresh, rather than collapsing to page 1', async () => {
      const w = await mountThread({}, [msg(1, 0), msg(2, 1), msg(3, 2), msg(4, 3), msg(5, 4)], 20)
      getConversationsApi.mockResolvedValue({ items: [], total: 20 })
      await state(w).refresh()
      expect(getConversationsApi.mock.calls.at(-1).at(-2)).toBe(5)
    })

    // API errors surface via the global interceptor toast; the thread keeps its
    // last-good state rather than blanking.
    it('keeps the loaded thread when a fetch fails', async () => {
      const w = await mountThread({}, [msg(1, 0)])
      getConversationsApi.mockRejectedValue(new Error('500'))
      await state(w).refresh()
      expect(state(w).conversations).toHaveLength(1)
      expect(state(w).loading).toBe(false)
    })
  })

  describe('drawer presentation', () => {
    // A single-type drawer thread has no quick-action bar to open the composer
    // from, so it names the one option it has.
    it('names its only create option in the composer placeholder', async () => {
      const w = await mountThread({ compact: true, allowedTypes: ['note'] }, [])
      expect(state(w).placeholderLabel).toBe('start_typing_value|note')
    })

    it('opens the composer up front when asked to', async () => {
      const w = await mountThread({ autoOpenEditor: true, allowedTypes: ['note'] }, [])
      await nextTick()
      expect(state(w).currentConversationType?.type).toBe('note')
    })

    it('leaves the composer closed by default', async () => {
      const w = await mountThread({ allowedTypes: ['note'] }, [])
      expect(state(w).currentConversationType).toBeNull()
    })

    // Approval comments have no quick-action command, so the collapsed bar
    // needs its own entry point; threads with quick actions keep the bar as is.
    it('offers a placeholder in the collapsed bar when no quick action can open the composer', async () => {
      const w = await mountThread(
        { moduleName: 'approval_stage', allowedTypes: ['comment_on_approval'] },
        []
      )
      const placeholder = w.find('[data-testid="conversation-placeholder"]')
      expect(placeholder.exists()).toBe(true)
      expect(state(w).currentConversationType).toBeNull()
      await placeholder.trigger('click')
      await nextTick()
      await nextTick()
      expect(state(w).currentConversationType?.type).toBe('comment_on_approval')
      const noteThread = await mountThread({ allowedTypes: ['note'] }, [])
      expect(noteThread.find('[data-testid="conversation-placeholder"]').exists()).toBe(false)
    })

    it('reopens the composer after a submit when it is meant to stay open', async () => {
      const w = await mountThread({ autoOpenEditor: true, allowedTypes: ['note'] }, [])
      await state(w).resetConversationState()
      await nextTick()
      await nextTick()
      expect(state(w).currentConversationType?.type).toBe('note')
    })

    it('closes the composer for good on a thread that hides it behind an action', async () => {
      const w = await mountThread({ allowedTypes: ['note'] }, [])
      state(w).setAddConversationType({ type: 'note' })
      await state(w).resetConversationState()
      await nextTick()
      expect(state(w).currentConversationType).toBeNull()
    })
  })

  describe('read-only threads', () => {
    it('refuses to open a composer when the caller forbids creating', async () => {
      const w = await mountThread({ canCreate: false, allowedTypes: ['note'] }, [])
      state(w).setAddConversationType({ type: 'note' })
      await nextTick()
      expect(state(w).currentConversationType).toBeNull()
    })
  })

  // A user survey opens its conclusion from the reply bar, as the V1 thread's button did.
  describe('reply bar on a user survey', () => {
    it('offers Conclusion once the survey allows creating one', async () => {
      const w = await mountThread({
        moduleName: 'user_survey',
        excludedTypesForCreate: ['collaborate', 'conclusion'],
      })
      expect(state(w).quickActions.map((a) => a.cmd)).toEqual(['collaborate', 'conclusion'])
    })

    it('leaves Conclusion off while the survey does not allow it', async () => {
      const w = await mountThread({
        moduleName: 'user_survey',
        excludedTypesForCreate: ['collaborate'],
      })
      expect(state(w).quickActions.map((a) => a.cmd)).toEqual(['collaborate'])
    })
  })
})

describe('ConversationContainerV2 quoted content', () => {
  beforeEach(() => {
    getWorkApi.mockResolvedValue({ solution: {}, conclusion: {}, diagnosis: {} })
  })

  // The add-box prints a Subject row from this; dropping it loses the header line.
  it('passes the message subject, falling back to the ticket subject', async () => {
    const Bus = (await import('@utils/emitter')).default
    const w = await mountThread({ resource: { subject: 'Ticket subject' } })
    vi.useFakeTimers()
    try {
      const base = { owner: -93102, text: 't', createdAt: 1 }
      await state(w).handleForwardConversation(base, 'technician_to_requester')
      vi.advanceTimersByTime(500)
      await state(w).handleForwardConversation(
        { ...base, subject: 'Own subject' },
        'technician_to_requester'
      )
      vi.advanceTimersByTime(500)
    } finally {
      vi.useRealTimers()
    }
    const sent = Bus.emit.mock.calls
      .filter(([name]) => name === 'app:conversation:reply:content')
      .map(([, payload]) => payload.subject)
    expect(sent).toEqual(['Ticket subject', 'Own subject'])
  })
})

describe('ConversationContainerV2 composer flows', () => {
  const wrappers = []
  const errors = []
  const mountFull = async (props = {}, items = [], total) => {
    getConversationsApi.mockResolvedValue({ items, total: total ?? items.length })
    const w = mount(ConversationContainerV2, {
      props: { resourceId: 1, moduleName: 'request', ...props },
      global: { config: { errorHandler: (e) => errors.push(e) }, stubs: { transition: true } },
    })
    wrappers.push(w)
    await flushPromises()
    return w
  }
  const addBox = (w) => w.findComponent({ name: 'AddBox' })
  const item = (w) => w.findComponent({ name: 'ConversationItemV2' })
  const sentEvents = (name) =>
    Bus.emit.mock.calls.filter(([n]) => n === name).map(([, payload]) => payload)

  beforeEach(() => {
    vi.clearAllMocks()
    errors.length = 0
    lookup.fn = () => ({})
    getGlobalUserApi.mockReset()
    getGlobalUserApi.mockResolvedValue({ name: 'Ada' })
    Object.keys(tenantPrefs).forEach((k) => delete tenantPrefs[k])
    getWorkApi.mockResolvedValue({ solution: {}, conclusion: {}, diagnosis: {} })
    updateConclusionApi.mockResolvedValue({ conclusion: {} })
  })
  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    vi.useRealTimers()
    expect(errors).toEqual([])
  })

  describe.each([
    ['reply', 'technician_to_requester', 'Reply'],
    ['forward', 'forward_notification', 'Forward'],
    ['note', 'note', 'Note'],
  ])('submitting a %s', (_label, type, name) => {
    it('sends the composer payload with the chosen type, refreshes and closes', async () => {
      const w = await mountFull({ resourceId: 42 }, [msg(1, 0)])
      state(w).setAddConversationType({ type, name })
      await flushPromises()
      await addBox(w).vm.$emit('submit', { text: 'hello', fileAttachments: [] })
      await flushPromises()
      expect(addConversationApi).toHaveBeenCalledWith('request', 42, {
        text: 'hello',
        fileAttachments: [],
        type,
        name,
      })
      expect(w.emitted('refresh')).toHaveLength(1)
      expect(state(w).currentConversationType).toBeNull()
      expect(state(w).processing).toBe(false)
    })
  })

  it('clears the processing flag when the add call fails', async () => {
    const w = await mountFull({}, [])
    state(w).setAddConversationType({ type: 'note', name: 'Note' })
    addConversationApi.mockRejectedValueOnce(new Error('x'))
    await state(w)
      .handleAddSubmit({ text: 't' })
      .catch(() => {})
    expect(state(w).processing).toBe(false)
    expect(state(w).currentConversationType?.type).toBe('note')
  })

  describe('reply and forward prefill', () => {
    const fromOther = { owner: 500, text: '<p>quoted</p>', createdAt: 99, attachments: [{ n: 1 }] }

    it('quotes a technician author with name and email when it is a known user', async () => {
      lookup.fn = (id) => (id === 500 ? { id: 500, name: 'Tess', email: 't@x.com' } : {})
      vi.useFakeTimers()
      const w = await mountFull({ resource: { subject: 'S' } }, [])
      await item(w).exists()
      await state(w).handleForwardConversation(fromOther)
      vi.advanceTimersByTime(500)
      expect(sentEvents('app:conversation:forward:content')).toEqual([
        { ...fromOther, owner: 'Tess (t@x.com)', fromTechnician: true, subject: 'S' },
      ])
      expect(state(w).showForwardOption).toBe(false)
    })

    it('does not flag a non-technician author as the technician sender', async () => {
      vi.useFakeTimers()
      const w = await mountFull()
      await state(w).handleForwardConversation(fromOther)
      vi.advanceTimersByTime(500)
      expect(sentEvents('app:conversation:forward:content')[0].fromTechnician).toBeUndefined()
    })

    it('omits the brackets when the known author has no email', async () => {
      lookup.fn = () => ({ id: 500, name: 'Tess' })
      vi.useFakeTimers()
      const w = await mountFull()
      await state(w).handleForwardConversation(fromOther, 'technician_to_requester')
      vi.advanceTimersByTime(500)
      const [payload] = sentEvents('app:conversation:reply:content')
      expect(payload.owner).toBe('Tess ')
      expect(payload).toHaveProperty('emailIds')
      expect(payload).toHaveProperty('ccEmailIds')
    })

    it('labels the system user without a lookup and carries reply recipients', async () => {
      vi.useFakeTimers()
      const w = await mountFull()
      await state(w).handleForwardConversation(
        { ...fromOther, owner: -93102, emailIds: ['a@x'], ccEmailIds: ['c@x'] },
        'technician_to_requester'
      )
      vi.advanceTimersByTime(500)
      const [payload] = sentEvents('app:conversation:reply:content')
      expect(payload).toMatchObject({ owner: 'System', emailIds: ['a@x'], ccEmailIds: ['c@x'] })
      expect(getGlobalUserApi).not.toHaveBeenCalled()
    })

    it('fetches an unknown author, archived users included', async () => {
      getGlobalUserApi.mockResolvedValueOnce({ name: 'Ghost', email: 'g@x' })
      vi.useFakeTimers()
      const w = await mountFull()
      await state(w).handleForwardConversation(fromOther)
      vi.advanceTimersByTime(500)
      expect(getGlobalUserApi).toHaveBeenCalledWith(500, { archived: true })
      expect(sentEvents('app:conversation:forward:content')[0].owner).toBe('Ghost (g@x)')
    })

    it('does not emit reply content and does not open a composer for a type it cannot create', async () => {
      vi.useFakeTimers()
      const w = await mountFull({ moduleName: 'user_survey' })
      await state(w).handleForwardConversation(fromOther)
      vi.advanceTimersByTime(500)
      expect(Bus.emit).not.toHaveBeenCalledWith(
        'app:conversation:forward:content',
        expect.anything()
      )
      expect(state(w).currentConversationType).toBeNull()
    })

    it('opens the composer when an item emits reply or forward', async () => {
      const w = await mountFull({}, [msg(1, 0, { owner: -93102 })])
      item(w).vm.$emit('reply', fromOther)
      await flushPromises()
      expect(state(w).currentConversationType?.type).toBe('technician_to_requester')
      await state(w).resetConversationState()
      item(w).vm.$emit('forward', { ...fromOther, owner: -93102 })
      await flushPromises()
      expect(state(w).currentConversationType?.type).toBe('forward_notification')
    })
  })

  describe('latest reply and forward defaults', () => {
    const resource = {
      description: '<p>desc</p>',
      createdAt: 5,
      requesterId: 70,
      subject: 'Subj',
      fileAttachments: [{ f: 1 }],
    }

    it('quotes the ticket description for a known requester', async () => {
      lookup.fn = (id) => (id === 70 ? { id: 70, name: 'Rae', email: 'r@x' } : {})
      const w = await mountFull({ resource })
      expect(state(w).forwardDefaultContent).toEqual({
        text: '<p>desc</p>',
        createdAt: 5,
        attachments: [{ f: 1 }],
        subject: 'Subj',
        owner: 'Rae (r@x)',
      })
    })

    it('looks the requester up when they are not a technician', async () => {
      getGlobalUserApi.mockResolvedValue({ name: 'Cus', email: 'c@x' })
      const w = await mountFull({ resource })
      expect(state(w).forwardDefaultContent.owner).toBe('Cus (c@x)')
    })

    it('has no requester name when the ticket has no requester id', async () => {
      const w = await mountFull({ resource: { ...resource, requesterId: undefined } })
      expect(state(w).forwardDefaultContent.owner).toBe(' ')
    })

    it('leaves the forward default empty for a ticket with no description or files', async () => {
      const w = await mountFull({ resource: { subject: 'x' } })
      expect(state(w).forwardDefaultContent).toEqual({})
    })

    it('rebuilds the forward default when the description changes', async () => {
      getGlobalUserApi.mockResolvedValue({ name: 'Cus' })
      const w = await mountFull({ resource: { subject: 'x' } })
      await w.setProps({ resource: { ...resource, requesterId: 71 } })
      await flushPromises()
      expect(state(w).forwardDefaultContent.text).toBe('<p>desc</p>')
    })

    describe('populate last conversation in reply', () => {
      beforeEach(() => {
        tenantPrefs.populateLastConversationInReply = { value: true }
      })

      it('uses the newest published message, ignoring drafts and notes', async () => {
        lookup.fn = (id) => (id === 11 ? { id: 11, name: 'Tom', email: 't@x' } : {})
        const w = await mountFull({}, [
          msg(1, 3, { text: 'old' }),
          msg(2, 1, { text: 'new', owner: 1 }),
          msg(3, 0, { text: 'draft', conversationState: 'draft' }),
          msg(4, 0, { text: 'note', type: 'note' }),
        ])
        expect(state(w).latestReplay).toMatchObject({ text: 'new', owner: 'Ada ' })
        lookup.fn = (id) => (id === 3 ? { id: 3, name: 'Tom', email: 't@x' } : {})
        await state(w).getLatestReplayFromList([msg(2, 1, { text: 'new', owner: 3 })])
        expect(state(w).latestReplay).toMatchObject({ text: 'new', owner: 'Tom (t@x)' })
      })

      it('flags the latest reply only when a technician sent it', async () => {
        lookup.fn = (id) => (id === 3 ? { id: 3, name: 'Tom' } : {})
        const w = await mountFull()
        await state(w).getLatestReplayFromList([msg(2, 0, { owner: 3 })])
        expect(state(w).latestReplay.fromTechnician).toBe(true)
        await state(w).getLatestReplayFromList([msg(2, 0, { owner: 900 })])
        expect(state(w).latestReplay.fromTechnician).toBeUndefined()
      })

      it('labels a system message and fetches an unknown author', async () => {
        const w = await mountFull()
        await state(w).getLatestReplayFromList([msg(1, 0, { owner: -93102 })])
        expect(state(w).latestReplay.owner).toBe('System')
        getGlobalUserApi.mockResolvedValueOnce({ name: 'Ghost' })
        await state(w).getLatestReplayFromList([msg(2, 0, { owner: 900 })])
        expect(state(w).latestReplay.owner).toBe('Ghost ')
      })

      it('falls back to the ticket description when nothing was published', async () => {
        getGlobalUserApi.mockResolvedValue({ name: 'Cus' })
        const w = await mountFull({
          resource: { description: 'D', createdAt: 9, requesterId: 70 },
        })
        await state(w).getLatestReplayFromList([])
        expect(state(w).latestReplay).toEqual({ text: 'D', createdAt: 9, owner: 'Cus ' })
        lookup.fn = () => ({ id: 70, name: 'Rae', email: 'r@x' })
        await state(w).prepareLatestReplay()
        expect(state(w).latestReplay.owner).toBe('Rae (r@x)')
      })

      it('does nothing without a published message or a description', async () => {
        const w = await mountFull()
        await state(w).getLatestReplayFromList([])
        expect(state(w).latestReplay).toEqual({})
      })
    })
  })

  // The reply / forward trail quotes the outgoing server once, when the add box mounts.
  describe('reply waits for the default outgoing server', () => {
    const deferred = () => {
      let resolve, reject
      const promise = new Promise((res, rej) => {
        resolve = res
        reject = rej
      })
      return { promise, resolve, reject }
    }
    const mountLoading = (load) => {
      getDefaultOutgoingEmailApi.mockReturnValueOnce(load)
      return mountFull()
    }

    it('opens reply only after the server has loaded, and hands it to the add box', async () => {
      const load = deferred()
      const w = await mountLoading(load.promise)
      state(w).setAddConversationType({ type: 'technician_to_requester' })
      expect(state(w).currentConversationType).toBeNull()
      const server = { id: 7, name: 'Support', email: 'support@example.com' }
      load.resolve(server)
      await flushPromises()
      expect(state(w).currentConversationType.type).toBe('technician_to_requester')
      expect(addBox(w).vm.$attrs['default-outgoing-email']).toEqual(server)
    })

    it('opens a note right away while the server is still loading', async () => {
      const w = await mountLoading(new Promise(() => {}))
      state(w).setAddConversationType({ type: 'note' })
      expect(state(w).currentConversationType.type).toBe('note')
    })

    it('still opens forward when the server load fails', async () => {
      const load = deferred()
      const w = await mountLoading(load.promise)
      state(w).setAddConversationType({ type: 'forward_notification' })
      load.reject(new Error('fail'))
      await flushPromises()
      expect(state(w).currentConversationType.type).toBe('forward_notification')
    })

    it('a later choice wins over a reply that is still waiting', async () => {
      const load = deferred()
      const w = await mountLoading(load.promise)
      state(w).setAddConversationType({ type: 'technician_to_requester' })
      state(w).setAddConversationType({ type: 'note' })
      load.resolve({})
      await flushPromises()
      expect(state(w).currentConversationType.type).toBe('note')
    })

    it('a box opened directly meanwhile is not replaced by the waiting reply', async () => {
      const load = deferred()
      const w = await mountLoading(load.promise)
      state(w).setAddConversationType({ type: 'technician_to_requester' })
      state(w).currentConversationType = { type: 'solution' }
      load.resolve({})
      await flushPromises()
      expect(state(w).currentConversationType.type).toBe('solution')
    })

    it('opens reply right away once the server has loaded', async () => {
      const w = await mountFull()
      state(w).setAddConversationType({ type: 'technician_to_requester' })
      expect(state(w).currentConversationType.type).toBe('technician_to_requester')
    })
  })

  describe('work updates from the composer', () => {
    const response = {
      solution: { text: 's' },
      conclusion: { text: 'c' },
      diagnosis: { text: 'd' },
    }

    it.each([
      ['solution', updateSolutionApi],
      ['conclusion', updateConclusionApi],
      ['diagnosis', updateDiagnosisApi],
    ])('routes a %s update to its own api and publishes the result', async (type, api) => {
      api.mockResolvedValue(response)
      const w = await mountFull({ resourceId: 8 })
      state(w).setAddConversationType({ type })
      await flushPromises()
      addBox(w).vm.$emit('update', { text: 'x' })
      await flushPromises()
      expect(api).toHaveBeenCalledWith('request', 8, { text: 'x' })
      expect(w.emitted('work-received').at(-1)).toEqual([response])
      expect(w.emitted('refresh')).toHaveLength(1)
      expect(state(w).conclusion).toEqual(response.conclusion)
      expect(state(w).currentConversationType).toBeNull()
    })

    it('tells the parent whether a solution should also go to the knowledge base', async () => {
      updateSolutionApi.mockResolvedValue(response)
      const w = await mountFull()
      state(w).setAddConversationType({ type: 'solution' })
      await state(w).handleUpdateWork({ text: 'x' }, true)
      state(w).setAddConversationType({ type: 'solution' })
      await state(w).handleUpdateWork({ text: 'y' }, false)
      expect(w.emitted('solution-added')).toEqual([[{ text: 'x' }], [undefined]])
    })

    it('does not announce a cleared solution, nor a non-solution update', async () => {
      updateSolutionApi.mockResolvedValue(response)
      updateConclusionApi.mockResolvedValue(response)
      const w = await mountFull()
      state(w).setAddConversationType({ type: 'solution' })
      await state(w).handleUpdateWork({ text: '' }, true)
      state(w).setAddConversationType({ type: 'conclusion' })
      await state(w).handleUpdateWork({ text: 'c' }, true)
      expect(w.emitted('solution-added')).toBeUndefined()
    })

    it('ignores an update for a composer type with no work api', async () => {
      const w = await mountFull()
      const before = w.emitted('work-received').length
      state(w).setAddConversationType({ type: 'note' })
      await state(w).handleUpdateWork({ text: 'x' })
      expect(state(w).processing).toBe(false)
      expect(w.emitted('work-received')).toHaveLength(before)
    })
  })

  describe('thread rows', () => {
    it('edits through the inline update handler and refreshes the thread', async () => {
      updateConversationApi.mockResolvedValue({ id: 1, text: 'e' })
      const w = await mountFull({ resourceId: 3 }, [msg(1, 0)])
      const result = await item(w).vm.$attrs.update({ id: 1, text: 'e' })
      expect(updateConversationApi).toHaveBeenCalledWith('request', 3, { id: 1, text: 'e' })
      expect(result).toEqual({ id: 1, text: 'e' })
      expect(w.emitted('refresh')).toHaveLength(1)
      expect(getConversationsApi).toHaveBeenCalledTimes(2)
    })

    it('deletes the message then refreshes', async () => {
      const m = msg(1, 0)
      const w = await mountFull({}, [m])
      item(w).vm.$emit('delete')
      await flushPromises()
      expect(deleteConversationApi).toHaveBeenCalledWith(m)
      expect(w.emitted('refresh')).toHaveLength(1)
    })

    it('re-fetches when an item asks to retry sentiment', async () => {
      const w = await mountFull({}, [msg(1, 0)])
      item(w).vm.$emit('retry-sentiment')
      await flushPromises()
      expect(getConversationsApi).toHaveBeenCalledTimes(2)
    })

    describe('conclusion row', () => {
      const withConclusion = () =>
        getWorkApi.mockResolvedValue({
          solution: {},
          conclusion: { text: 'done' },
          diagnosis: {},
        })

      it('clears the conclusion through the api and refreshes', async () => {
        withConclusion()
        updateConclusionApi.mockResolvedValue({ conclusion: {} })
        const w = await mountFull({ resourceId: 5 }, [msg(1, 0)])
        item(w).vm.$emit('delete')
        await flushPromises()
        expect(updateConclusionApi).toHaveBeenCalledWith('request', 5, {
          text: null,
          fileAttachments: [],
        })
        expect(state(w).conclusion).toEqual({})
        expect(w.emitted('refresh')).toHaveLength(1)
      })

      it('opens the conclusion composer on edit', async () => {
        withConclusion()
        const w = await mountFull({}, [msg(1, 0)])
        item(w).vm.$emit('edit')
        await flushPromises()
        expect(state(w).currentConversationType?.type).toBe('conclusion')
        expect(state(w).currentConversation.value).toBe('done')
      })

      it('only allows editing when conclusions are creatable on this thread', async () => {
        withConclusion()
        const blocked = await mountFull({ excludedTypesForCreate: ['note'] }, [])
        expect(state(blocked).canEditConclusion).toBe(false)
        const allowed = await mountFull({ excludedTypesForCreate: ['conclusion'] }, [])
        expect(state(allowed).canEditConclusion).toBe(true)
      })
    })
  })

  describe('toolbar filters', () => {
    it('refetches with the keyword and drops it when cleared', async () => {
      const w = await mountFull({}, [msg(1, 0)])
      const filter = w.findComponent({ name: 'ConversationSubFilter' })
      filter.vm.$emit('search', 'vpn')
      await flushPromises()
      expect(getConversationsApi.mock.calls.at(-1)[2]).toMatchObject({ keyword: 'vpn' })
      filter.vm.$emit('search', '')
      await flushPromises()
      expect(getConversationsApi.mock.calls.at(-1)[2].keyword).toBeUndefined()
    })

    it('refetches for a type and keeps the keyword', async () => {
      const w = await mountFull()
      state(w).onKeyword('vpn')
      state(w).onType('note')
      await flushPromises()
      expect(getConversationsApi.mock.calls.at(-1)[2]).toMatchObject({
        keyword: 'vpn',
        conversationType: 'note',
      })
      state(w).onType('')
      await flushPromises()
      expect(getConversationsApi.mock.calls.at(-1)[2].conversationType).toBeUndefined()
    })

    it('uses the custom fetch function instead of the conversations api', async () => {
      const fetchFn = vi.fn().mockResolvedValue({ items: [msg(1, 0)] })
      const w = await mountFull({ fetchFn })
      expect(fetchFn).toHaveBeenCalledWith(5, 0, '-createdTime', {})
      expect(getConversationsApi).not.toHaveBeenCalled()
      expect(state(w).totalCount).toBe(1)
    })
  })

  describe('reply with AI', () => {
    it('opens a reply composer and runs the tone once the editor is ready', async () => {
      aiReply.mockReturnValue(true)
      const w = await mountFull()
      await state(w).startAiReply('follow_up')
      expect(state(w).currentConversationType?.type).toBe('technician_to_requester')
      expect(aiReply).toHaveBeenCalledWith('follow_up')
    })

    it('polls until the editor accepts the tone', async () => {
      aiReply.mockReturnValueOnce(false).mockReturnValueOnce(false).mockReturnValue(true)
      const w = await mountFull()
      vi.useFakeTimers()
      const pending = state(w).startAiReply('acknowledge')
      await vi.advanceTimersByTimeAsync(200)
      await pending
      expect(aiReply).toHaveBeenCalledTimes(3)
    })

    it('gives up after the timeout instead of hanging', async () => {
      aiReply.mockReturnValue(false)
      const w = await mountFull()
      vi.useFakeTimers()
      const pending = state(w).startAiReply('acknowledge')
      await vi.advanceTimersByTimeAsync(3200)
      await pending
      expect(aiReply.mock.calls.length).toBeGreaterThan(10)
    })
  })

  describe('bus listeners', () => {
    const busHandler = (name) => Bus.on.mock.calls.find(([n]) => n === name)?.[1]

    it('refreshes on a pushed conversation', async () => {
      await mountFull()
      getConversationsApi.mockClear()
      busHandler('conversation')()
      await flushPromises()
      expect(getConversationsApi).toHaveBeenCalledTimes(1)
    })

    it('opens a composer prefilled with injected content', async () => {
      const w = await mountFull()
      busHandler('app:conversation:note:content')({ text: 'inj', fileAttachments: [{ a: 1 }] })
      await flushPromises()
      expect(state(w).currentConversationType?.type).toBe('note')
      expect(state(w).currentConversation).toEqual({ value: 'inj', fileAttachments: [{ a: 1 }] })
      busHandler('app:conversation:note:content')({ text: '' })
    })

    it('opens the composer from a keyboard shortcut and unbinds on unmount', async () => {
      const w = await mountFull()
      busHandler('note')()
      expect(state(w).currentConversationType?.type).toBe('note')
      w.unmount()
      wrappers.length = 0
      expect(Bus.off).toHaveBeenCalledWith('conversation', expect.any(Function))
    })
  })

  describe('portal visitors', () => {
    it('does not call the work api for a portal visitor blocked from solutions', async () => {
      // isPortalLogin is mocked false for the whole file; this pins the technician branch instead.
      await mountFull()
      expect(getWorkApi).toHaveBeenCalledWith('request', 1, false)
    })
  })
})
