import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ user: { value: { id: 7, userType: 'technician' } } }),
}))
vi.mock('@/utils/emitter', () => ({
  default: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

const mockIsWorklogAddAllowed = vi.fn(() => true)
vi.mock('@/components/worklog/worklog-access', () => ({
  isWorklogAddAllowed: (...a) => mockIsWorklogAddAllowed(...a),
}))

const mockGetWorklogApi = vi.fn()
const mockCreateWorklogApi = vi.fn()
const mockUpdateWorklogApi = vi.fn()
vi.mock('@/components/worklog/api', () => ({
  getWorklogApi: (...a) => mockGetWorklogApi(...a),
  createWorklogApi: (...a) => mockCreateWorklogApi(...a),
  updateWorklogApi: (...a) => mockUpdateWorklogApi(...a),
}))

import WorkTrackerCard from '../work-tracker-card.vue'
import Bus from '@/utils/emitter'

const baseResource = { id: 1, groupId: 5 }

function mountPanel(props = {}) {
  return shallowMount(WorkTrackerCard, {
    props: { resource: baseResource, resourceId: 1, moduleName: 'task', ...props },
  })
}

// Note: `wrapper.vm.$.setupState` auto-unwraps top-level refs (same
// convention `components/__tests__/detail.test.js` already uses), so a ref
// is read/written directly — never through a trailing `.value` here.

describe('WorkTrackerCard — mount', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetWorklogApi.mockResolvedValue({ items: [] })
  })

  it('renders without error and fetches active trackers on mount', () => {
    const wrapper = mountPanel()
    expect(wrapper.exists()).toBe(true)
    expect(mockGetWorklogApi).toHaveBeenCalledWith('task', 1, 100, 0)
  })

  it('uses the host module for every worklog call', () => {
    mountPanel({ moduleName: 'request', resourceId: 9 })
    expect(mockGetWorklogApi).toHaveBeenCalledWith('request', 9, 100, 0)
  })

  it('hides the add controls when disabled', () => {
    const wrapper = mountPanel({ disabled: true })
    expect(wrapper.find('[aria-label="add_work_log"]').exists()).toBe(false)
    expect(wrapper.find('[aria-label="start"]').exists()).toBe(false)
  })

  // As a fragment, each closed drawer's trigger span became a flex item of the
  // rail's panel stack and earned its gap.
  it('wraps the card and its drawers in one root element', () => {
    const wrapper = mountPanel()
    expect(wrapper.element.tagName).toBe('DIV')
    expect(wrapper.findComponent({ name: 'DetailCard' }).exists()).toBe(true)
    expect(wrapper.findAllComponents({ name: 'FlotoDrawer' })).toHaveLength(2)
  })
})

describe('WorkTrackerCard — canAddWorklog', () => {
  beforeEach(() => vi.clearAllMocks())

  it('is driven by isWorklogAddAllowed with the host customRules', () => {
    mockGetWorklogApi.mockResolvedValue({ items: [] })
    const customRules = { allowedWorklogAccess: 'all' }
    const wrapper = mountPanel({ customRules })
    expect(wrapper.vm.$.setupState.canAddWorklog).toBe(true)
    expect(mockIsWorklogAddAllowed).toHaveBeenCalledWith(customRules, baseResource, {
      id: 7,
      userType: 'technician',
    })
  })

  it('defaults customRules to {}', () => {
    mockGetWorklogApi.mockResolvedValue({ items: [] })
    mountPanel()
    expect(mockIsWorklogAddAllowed).toHaveBeenCalledWith({}, baseResource, expect.any(Object))
  })

  it('is false when isWorklogAddAllowed says so', () => {
    mockIsWorklogAddAllowed.mockReturnValueOnce(false)
    mockGetWorklogApi.mockResolvedValue({ items: [] })
    const wrapper = mountPanel()
    expect(wrapper.vm.$.setupState.canAddWorklog).toBe(false)
  })
})

describe('WorkTrackerCard — refreshActiveWorklog', () => {
  beforeEach(() => vi.clearAllMocks())

  it('keeps only time-based entries in start/pause state, mapped to tracker shape', async () => {
    mockGetWorklogApi.mockResolvedValue({
      items: [
        {
          id: 1,
          timeBasedWorkLog: true,
          workLogState: 'start',
          technicianId: 7,
          description: 'A',
          timeTaken: 5000,
        },
        { id: 2, timeBasedWorkLog: true, workLogState: 'stop', technicianId: 7 },
        { id: 3, timeBasedWorkLog: false, workLogState: 'start', technicianId: 7 },
        { id: 4, timeBasedWorkLog: true, workLogState: 'pause', technicianId: 8, description: 'B' },
      ],
    })
    const wrapper = mountPanel()
    await wrapper.vm.$.setupState.refreshActiveWorklog()
    const trackers = wrapper.vm.$.setupState.trackers
    expect(trackers.map((t) => t.id)).toEqual([1, 4])
    expect(trackers[0]).toMatchObject({
      isRunning: true,
      technicianId: 7,
      description: 'A',
      elapsed: 5000,
    })
    expect(trackers[1]).toMatchObject({ isRunning: false, technicianId: 8, description: 'B' })
  })

  it('falls back to an empty list on fetch failure', async () => {
    // Persistent (not *Once*) rejection: onMounted already fires one fetch
    // on mountPanel(), so a *Once* override here would be consumed by that
    // automatic call and let the explicit call below fall through to
    // whatever resolved value a previous test left as the mock's standing
    // implementation (vi.clearAllMocks() resets call history, not that).
    mockGetWorklogApi.mockRejectedValue(new Error('network'))
    const wrapper = mountPanel()
    await wrapper.vm.$.setupState.refreshActiveWorklog()
    expect(wrapper.vm.$.setupState.trackers).toEqual([])
  })
})

describe('WorkTrackerCard — formatElapsed', () => {
  beforeEach(() => {
    mockGetWorklogApi.mockResolvedValue({ items: [] })
  })

  it.each([
    [0, '00:00:00'],
    [5000, '00:00:05'],
    [65000, '00:01:05'],
    [3661000, '01:01:01'],
  ])('formats %ims as %s', (ms, expected) => {
    const wrapper = mountPanel()
    expect(wrapper.vm.$.setupState.formatElapsed(ms)).toBe(expected)
  })
})

describe('WorkTrackerCard — tracker actions', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetWorklogApi.mockResolvedValue({ items: [] })
    mockUpdateWorklogApi.mockResolvedValue({})
  })

  it('pauseTracker calls updateWorklogApi with workLogState pause and refetches', async () => {
    const wrapper = mountPanel()
    const tk = { id: 1, raw: { id: 1, technicianId: 7 } }
    await wrapper.vm.$.setupState.pauseTracker(tk)
    expect(mockUpdateWorklogApi).toHaveBeenCalledWith('task', 1, {
      id: 1,
      technicianId: 7,
      workLogState: 'pause',
    })
    expect(mockGetWorklogApi).toHaveBeenCalled()
    expect(Bus.emit).toHaveBeenCalledWith('refresh-worklog-list')
  })

  it('stopTracker calls updateWorklogApi with workLogState stop', async () => {
    const wrapper = mountPanel()
    const tk = { id: 2, raw: { id: 2 } }
    await wrapper.vm.$.setupState.stopTracker(tk)
    expect(mockUpdateWorklogApi).toHaveBeenCalledWith('task', 1, { id: 2, workLogState: 'stop' })
  })

  it('resumeTracker pauses every other running tracker before starting this one', async () => {
    const wrapper = mountPanel()
    wrapper.vm.$.setupState.trackers = [
      { id: 1, isRunning: true, raw: { id: 1 } },
      { id: 2, isRunning: false, raw: { id: 2 } },
    ]
    await wrapper.vm.$.setupState.resumeTracker({ id: 2, raw: { id: 2 } })
    // First call pauses tracker 1 (the other running one), last call starts tracker 2.
    expect(mockUpdateWorklogApi.mock.calls[0]).toEqual([
      'task',
      1,
      { id: 1, workLogState: 'pause' },
    ])
    expect(mockUpdateWorklogApi.mock.calls.at(-1)).toEqual([
      'task',
      1,
      { id: 2, workLogState: 'start' },
    ])
  })

  it('a busy tracker ignores a second action while the first is in flight', async () => {
    let resolveUpdate
    mockUpdateWorklogApi.mockReturnValueOnce(new Promise((r) => (resolveUpdate = r)))
    const wrapper = mountPanel()
    const tk = { id: 1, raw: { id: 1 } }
    const first = wrapper.vm.$.setupState.pauseTracker(tk)
    await wrapper.vm.$.setupState.pauseTracker(tk) // should no-op, tk is busy
    expect(mockUpdateWorklogApi).toHaveBeenCalledTimes(1)
    resolveUpdate({})
    await first
  })
})

describe('WorkTrackerCard — submitWorklog', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetWorklogApi.mockResolvedValue({ items: [] })
    mockCreateWorklogApi.mockResolvedValue({})
  })

  it('creates a time-based worklog, closes both surfaces, and refreshes', async () => {
    const wrapper = mountPanel()
    const state = wrapper.vm.$.setupState
    state.newWorklog = { timeBasedWorkLog: true, technicianId: 7 }
    state.addOpen = true
    state.timerOpen = true
    await state.submitWorklog()
    expect(mockCreateWorklogApi).toHaveBeenCalledWith('task', 1, {
      timeBasedWorkLog: true,
      technicianId: 7,
    })
    expect(state.addOpen).toBe(false)
    expect(state.timerOpen).toBe(false)
    expect(Bus.emit).toHaveBeenCalledWith('refresh-worklog-list')
  })

  it('does not re-enter while a submit is already in flight', async () => {
    let resolveCreate
    mockCreateWorklogApi.mockReturnValueOnce(new Promise((r) => (resolveCreate = r)))
    const wrapper = mountPanel()
    const state = wrapper.vm.$.setupState
    state.newWorklog = { timeBasedWorkLog: false }
    const first = state.submitWorklog()
    await state.submitWorklog()
    expect(mockCreateWorklogApi).toHaveBeenCalledTimes(1)
    resolveCreate({})
    await first
  })
})

describe('WorkTrackerCard — openManualLog / openAddTracker', () => {
  beforeEach(() => mockGetWorklogApi.mockResolvedValue({ items: [] }))

  it('openManualLog opens the drawer with a non-timer worklog defaulted to the current user', () => {
    const wrapper = mountPanel()
    const state = wrapper.vm.$.setupState
    state.openManualLog()
    expect(state.addOpen).toBe(true)
    expect(state.newWorklog.timeBasedWorkLog).toBe(false)
    expect(state.newWorklog.technicianId).toBe(7)
  })

  it('openAddTracker opens the timer modal with a running time-based worklog', () => {
    const wrapper = mountPanel()
    const state = wrapper.vm.$.setupState
    state.openAddTracker()
    expect(state.timerOpen).toBe(true)
    expect(state.newWorklog).toMatchObject({ timeBasedWorkLog: true, workLogState: 'start' })
  })
})

describe('WorkTrackerCard — work history drawer', () => {
  beforeEach(() => mockGetWorklogApi.mockResolvedValue({ items: [] }))

  it('mounts the history list only once the drawer has finished opening', async () => {
    const wrapper = mountPanel({ customRules: { a: 1 } })
    const state = wrapper.vm.$.setupState
    state.openHistory()
    await wrapper.vm.$nextTick()
    expect(state.workHistoryOpen).toBe(true)
    expect(wrapper.findComponent({ name: 'WorkLogContainer' }).exists()).toBe(false)
    state.handleDrawerTransition(true)
    await wrapper.vm.$nextTick()
    const list = wrapper.findComponent({ name: 'WorkLogContainer' })
    expect(list.exists()).toBe(true)
    expect(list.props('moduleName')).toBe('task')
    expect(list.props('customRules')).toEqual({ a: 1 })
  })

  it('gives the history list no record unless the host opts in (ticket parity)', async () => {
    const wrapper = mountPanel()
    wrapper.vm.$.setupState.handleDrawerTransition(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'WorkLogContainer' }).props('resource')).toEqual({})
  })

  it('passes historyResource to the history list when given', async () => {
    const record = { id: 1, technicianId: 7, groupId: 5 }
    const wrapper = mountPanel({ historyResource: record })
    wrapper.vm.$.setupState.handleDrawerTransition(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent({ name: 'WorkLogContainer' }).props('resource')).toEqual(record)
  })
})

describe('WorkTrackerCard — work history button', () => {
  beforeEach(() => mockGetWorklogApi.mockResolvedValue({ items: [] }))

  const historyButton = (wrapper) =>
    wrapper.findAllComponents({ name: 'MButton' }).find((b) => b.text() === 'work_history')

  it('is rendered with the card-action variant', () => {
    expect(historyButton(mountPanel()).attributes('variant')).toBe('card-action')
  })

  it('opens the drawer on click, and a second click keeps it open', async () => {
    const wrapper = mountPanel()
    expect(wrapper.vm.$.setupState.workHistoryOpen).toBe(false)
    await historyButton(wrapper).trigger('click')
    await historyButton(wrapper).trigger('click')
    expect(wrapper.vm.$.setupState.workHistoryOpen).toBe(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.findAllComponents({ name: 'FlotoDrawer' })[0].attributes('open')).toBe('true')
  })

  it('subtitles the drawer with the host module', () => {
    const drawer = mountPanel({ moduleName: 'request' }).findAllComponents({
      name: 'FlotoDrawer',
    })[0]
    expect(drawer.attributes('subtitle')).toBe('work_history_subtitle')
  })
})

describe('WorkTrackerCard — tracker row state', () => {
  beforeEach(() => mockGetWorklogApi.mockResolvedValue({ items: [] }))

  const stateLabel = async (isRunning) => {
    const wrapper = mountPanel()
    wrapper.vm.$.setupState.trackers = [
      { id: 1, raw: {}, technicianId: 7, description: '', isRunning, elapsed: 0 },
    ]
    await wrapper.vm.$nextTick()
    return wrapper.findAll('span').find((s) => /running|paused/.test(s.text()))
  }

  it('paints a running tracker green', async () => {
    expect((await stateLabel(true)).classes()).toContain('text-secondary-green')
  })

  // The shared class, not an arbitrary text-[var(--detail-text-muted)].
  it('mutes a paused tracker with the shared detail-text-muted class', async () => {
    expect((await stateLabel(false)).classes()).toContain('detail-text-muted')
  })
})
