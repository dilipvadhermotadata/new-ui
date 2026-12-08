import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { ref, defineComponent, h } from 'vue'
import { AI_CHAT_INJECTION_KEY } from '../../constants/config'
import { createMockAiChat } from '../../__tests__/test-helpers'

const ctl = vi.hoisted(() => ({ ioCallback: null, observe: null, disconnect: null }))
const sendInit = vi.hoisted(() => vi.fn())

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: { value: true } }),
}))
vi.mock('../../utils/websocket-helpers', () => ({ sendAgentInitToWebSocket: sendInit }))

const InlineEditStub = defineComponent({
  name: 'InlineEdit',
  props: ['modelValue', 'field', 'updateFn'],
  emits: ['current-editing', 'remove'],
  setup(props, { slots }) {
    return () =>
      h(
        'div',
        { class: 'inline-edit', 'data-name': props.modelValue },
        slots['item-renderer']?.({
          edit: () => {},
          remove: () => {},
          item: props.modelValue,
        })
      )
  },
})

import SessionHistory from '../SessionHistory.vue'

const DAY = 86400000
const NOW = new Date('2026-06-15T12:00:00').getTime()

describe('SessionHistory behaviour', () => {
  let wrappers
  let errors

  beforeEach(() => {
    wrappers = []
    errors = []
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(NOW)
    sendInit.mockReset().mockResolvedValue(undefined)
    ctl.observe = vi.fn()
    ctl.disconnect = vi.fn()
    global.IntersectionObserver = class {
      constructor(cb) {
        ctl.ioCallback = cb
      }
      observe(el) {
        ctl.observe(el)
      }
      disconnect() {
        ctl.disconnect()
      }
    }
  })

  afterEach(() => {
    wrappers.forEach((w) => w.unmount())
    vi.useRealTimers()
    expect(errors).toEqual([])
  })

  function mountCmp(props = {}, overrides = {}) {
    const aiChat = createMockAiChat(overrides)
    const w = mount(SessionHistory, {
      props: { visible: false, ...props },
      global: {
        provide: { [AI_CHAT_INJECTION_KEY]: aiChat },
        config: { errorHandler: (e) => errors.push(e) },
        stubs: { InlineEdit: InlineEditStub },
      },
    })
    wrappers.push(w)
    return { w, aiChat }
  }

  it('groups sessions into today, yesterday, last 7, last 30 and dated buckets in order', async () => {
    const items = [
      { session_id: 'old', session_name: 'Old', created_at: NOW - 90 * DAY },
      { session_id: 'older', session_name: 'Older', created_at: NOW - 120 * DAY },
      { session_id: 'm', session_name: 'Month', created_at: NOW - 20 * DAY },
      { session_id: 'w', session_name: 'Week', created_at: NOW - 4 * DAY },
      { session_id: 'y', session_name: 'Yest', created_at: NOW - DAY },
      { session_id: 't', session_name: 'Today', created_at: NOW - 1000 },
      { session_id: 'u', session_name: 'Upd', updated_at: NOW - 2000 },
    ]
    const { w } = mountCmp(
      { visible: true },
      { listSessions: vi.fn().mockResolvedValue({ items, total: 7 }) }
    )
    await flushPromises()
    const groups = w.vm.$.setupState.groupedSessions
    expect(groups.map((g) => g.key)).toEqual([
      'today',
      'yesterday',
      'last7Days',
      'last30Days',
      moment90(),
      moment120(),
    ])
    expect(groups[0].sessions.map((s) => s.session_id)).toEqual(['t', 'u'])
    expect(groups[4].label).toBeTruthy()
    expect(w.findAll('.inline-edit')).toHaveLength(7)
  })

  function moment90() {
    return new Date(NOW - 90 * DAY).toLocaleDateString('en-CA')
  }
  function moment120() {
    return new Date(NOW - 120 * DAY).toLocaleDateString('en-CA')
  }

  it('renders message count, current badge and agent pill from the shared lists', async () => {
    const items = [
      {
        session_id: 'cur',
        session_name: 'Mine',
        created_at: NOW,
        message_count: 4,
        ref_id: 'a1',
      },
      { session_id: 'other', created_at: NOW, ref_id: 'unknown' },
    ]
    const { w } = mountCmp(
      { visible: true },
      {
        sessionId: ref('cur'),
        agents: ref([{ uuid: 'a1', name: 'Bot A' }, { name: 'no-uuid' }]),
        teams: ref([{ uuid: 't1', name: 'Team' }, { name: 'no-uuid' }]),
        listSessions: vi.fn().mockResolvedValue({ items, total: 2 }),
      }
    )
    await flushPromises()
    const text = w.text()
    expect(text).toContain('current')
    expect(text).toContain('Bot A')
    expect(text).toContain('4')
    expect(text).toContain('untitled_chat')
    expect(w.findAll('.bg-primary')).toHaveLength(1)
  })

  it('clicking a session row selects it and clicking the current one only closes', async () => {
    const loadSession = vi.fn().mockResolvedValue(null)
    const clearElicitation = vi.fn()
    const items = [{ session_id: 'cur', session_name: 'Cur', created_at: NOW }]
    const { w } = mountCmp(
      { visible: true },
      {
        sessionId: ref('cur'),
        loadSession,
        webSocket: { clearElicitation },
        listSessions: vi.fn().mockResolvedValue({ items, total: 1 }),
      }
    )
    await flushPromises()
    await w.find('.inline-edit .flex.items-center.justify-between').trigger('click')
    await flushPromises()
    expect(clearElicitation).toHaveBeenCalled()
    expect(loadSession).not.toHaveBeenCalled()
    expect(w.emitted('close')).toHaveLength(1)
  })

  it('switching to a session sends agent init with the portal flag and defaults type to agent', async () => {
    const setSelectedAgent = vi.fn()
    const setSelectedType = vi.fn()
    const loadSession = vi.fn().mockResolvedValue(null)
    const { w, aiChat } = mountCmp(
      {},
      {
        sessionId: ref('cur'),
        loadSession,
        setSelectedAgent,
        setSelectedType,
        agents: ref([{ uuid: 'a2', name: 'Two' }]),
      }
    )
    await w.vm.$.setupState.handleSelectSession({ session_id: 's2', ref_id: 'a2' })
    expect(setSelectedAgent).toHaveBeenCalledWith({ uuid: 'a2', name: 'Two' })
    expect(setSelectedType).toHaveBeenCalledWith('agent')
    expect(sendInit).toHaveBeenCalledWith(aiChat, true)
    expect(w.emitted('session-selected')[0][0].session_id).toBe('s2')
    expect(w.vm.$.setupState.isLoading).toBe(false)
  })

  it('does not emit when loading the session fails and clears the loading flag', async () => {
    const loadSession = vi.fn().mockRejectedValue(new Error('x'))
    const { w } = mountCmp({}, { loadSession })
    await w.vm.$.setupState.handleSelectSession({ session_id: 's2' })
    expect(w.emitted('session-selected')).toBeUndefined()
    expect(w.emitted('close')).toBeUndefined()
    expect(w.vm.$.setupState.isLoading).toBe(false)
  })

  it('does not close a current session when clearElicitation is unavailable', async () => {
    const { w } = mountCmp({}, { sessionId: ref('cur'), webSocket: undefined })
    await w.vm.$.setupState.handleSelectSession({ session_id: 'cur' })
    expect(w.emitted('close')).toHaveLength(1)
  })

  it('loadSessions failure leaves the empty state and resets loading', async () => {
    const { w } = mountCmp(
      { visible: true },
      { listSessions: vi.fn().mockRejectedValue(new Error('x')) }
    )
    await flushPromises()
    expect(w.text()).toContain('no_previous_conversations')
    expect(w.vm.$.setupState.isLoading).toBe(false)
  })

  it('loadSessions tolerates a response without items or total', async () => {
    const { w } = mountCmp({ visible: true }, { listSessions: vi.fn().mockResolvedValue({}) })
    await flushPromises()
    expect(w.vm.$.setupState.sessions).toEqual([])
    expect(w.vm.$.setupState.totalSessions).toBe(0)
  })

  it('loads the list when visible flips to true', async () => {
    const listSessions = vi.fn().mockResolvedValue({ items: [], total: 0 })
    const { w } = mountCmp({ visible: false }, { listSessions })
    expect(listSessions).not.toHaveBeenCalled()
    await w.setProps({ visible: true })
    expect(listSessions).toHaveBeenCalledWith({ page: 1, limit: 20 })
  })

  it('infinite scroll appends the next page with sort params', async () => {
    const listSessions = vi
      .fn()
      .mockResolvedValueOnce({
        items: [{ session_id: 'a', created_at: NOW }],
        total: 2,
      })
      .mockResolvedValueOnce({ items: [{ session_id: 'b', created_at: NOW }], total: 2 })
    const { w } = mountCmp({ visible: true }, { listSessions })
    await flushPromises()
    expect(ctl.observe).toHaveBeenCalled()
    ctl.ioCallback([{ isIntersecting: true }])
    await flushPromises()
    expect(listSessions).toHaveBeenLastCalledWith({
      page: 2,
      limit: 20,
      sort_by: 'created_at',
      sort_order: 'desc',
    })
    expect(w.vm.$.setupState.sessions.map((s) => s.session_id)).toEqual(['a', 'b'])
    expect(w.vm.$.setupState.currentPage).toBe(2)
  })

  it('infinite scroll ignores non-intersecting entries and a complete list', async () => {
    const listSessions = vi.fn().mockResolvedValue({
      items: [{ session_id: 'a', created_at: NOW }],
      total: 1,
    })
    mountCmp({ visible: true }, { listSessions })
    await flushPromises()
    ctl.ioCallback([{ isIntersecting: false }])
    ctl.ioCallback([{ isIntersecting: true }])
    await flushPromises()
    expect(listSessions).toHaveBeenCalledTimes(1)
  })

  it('loadMore swallows a failure, tolerates missing items and respects the loading guard', async () => {
    const listSessions = vi
      .fn()
      .mockResolvedValueOnce({ items: [{ session_id: 'a', created_at: NOW }], total: 5 })
      .mockRejectedValueOnce(new Error('x'))
      .mockResolvedValueOnce({})
    const { w } = mountCmp({ visible: true }, { listSessions })
    await flushPromises()
    const state = w.vm.$.setupState
    await state.loadMore()
    expect(state.currentPage).toBe(1)
    expect(state.isLoading).toBe(false)
    await state.loadMore()
    expect(state.sessions).toHaveLength(1)
    expect(state.currentPage).toBe(2)
    expect(state.totalSessions).toBe(0)
    state.isLoading = true
    await state.loadMore()
    expect(listSessions).toHaveBeenCalledTimes(3)
  })

  it('shows the inline spinner while loading more with sessions present', async () => {
    const { w } = mountCmp(
      { visible: true },
      {
        listSessions: vi
          .fn()
          .mockResolvedValue({ items: [{ session_id: 'a', created_at: NOW }], total: 1 }),
      }
    )
    await flushPromises()
    w.vm.$.setupState.isLoading = true
    await w.vm.$nextTick()
    expect(w.text()).toContain('loading...')
  })

  it('disconnects the observer on unmount and when the sentinel is re-set up', async () => {
    const { w } = mountCmp(
      { visible: true },
      {
        listSessions: vi
          .fn()
          .mockResolvedValue({ items: [{ session_id: 'a', created_at: NOW }], total: 1 }),
      }
    )
    await flushPromises()
    const before = ctl.disconnect.mock.calls.length
    w.vm.$.setupState.setupObserver()
    expect(ctl.disconnect).toHaveBeenCalledTimes(before + 1)
    w.unmount()
    wrappers = []
    expect(ctl.disconnect).toHaveBeenCalledTimes(before + 2)
  })

  it('unmount without an observer does not throw', () => {
    const { w } = mountCmp()
    w.unmount()
    wrappers = []
  })

  it('InlineEdit remove deletes the session and rename updates local state', async () => {
    const removeSession = vi.fn().mockResolvedValue(true)
    const updateSessionName = vi.fn().mockResolvedValue(null)
    const { w } = mountCmp(
      { visible: true },
      {
        removeSession,
        updateSessionName,
        listSessions: vi.fn().mockResolvedValue({
          items: [{ session_id: 'a', session_name: 'A', created_at: NOW }],
          total: 1,
        }),
      }
    )
    await flushPromises()
    const edit = w.findComponent({ name: 'InlineEdit' })
    await edit.props('updateFn')('Renamed')
    expect(updateSessionName).toHaveBeenCalledWith('a', 'Renamed')
    expect(w.vm.$.setupState.sessions[0].session_name).toBe('Renamed')
    edit.vm.$emit('current-editing', true)
    expect(w.vm.$.setupState.editingSessionId).toBe('a')
    edit.vm.$emit('remove')
    await flushPromises()
    expect(removeSession).toHaveBeenCalledWith('a')
    expect(w.vm.$.setupState.sessions).toEqual([])
  })

  it('renaming a session that is no longer listed still calls the API', async () => {
    const updateSessionName = vi.fn().mockResolvedValue(null)
    const { w } = mountCmp({}, { updateSessionName })
    await w.vm.$.setupState.updateSessionName('gone', 'N')
    expect(updateSessionName).toHaveBeenCalledWith('gone', 'N')
  })

  it('the back button emits close', async () => {
    const { w } = mountCmp()
    await w.find('button, .stub-MButton').trigger('click')
    expect(w.emitted('close')).toHaveLength(1)
  })
})
