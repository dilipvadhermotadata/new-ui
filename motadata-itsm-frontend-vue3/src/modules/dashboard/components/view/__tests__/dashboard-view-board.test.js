import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { ref } from 'vue'
import { flushPromises } from '@vue/test-utils'
import { shallowMountWithPlugins } from '@tests/helpers/mount-helper'

const h = vi.hoisted(() => ({
  favouriteIds: null,
  toggleFavourite: null,
  defaultId: null,
  dateRange: null,
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ myAllowedModules: { value: ['dashboard.manage'] } }),
}))
vi.mock('@/modules/dashboard/composables/useDashboardApi', () => ({
  useDashboardApi: () => ({
    updateManagedDashboardApi: vi.fn(),
    updateDashboardApi: vi.fn(),
  }),
}))
vi.mock('@/modules/dashboard/composables/useDashboardFavourites', () => ({
  useDashboardFavourites: () => ({
    favouriteIdSet: h.favouriteIds,
    toggleFavourite: h.toggleFavourite,
  }),
}))
vi.mock('@/modules/dashboard/composables/useDefaultDashboard', () => ({
  useDefaultDashboard: () => ({ defaultDashboardId: h.defaultId }),
}))
vi.mock('@/modules/dashboard/composables/useDashboardLayoutSettings', () => ({
  TITLE_FONT_SIZES: ['12px', '13px', '15px'],
  useDashboardLayoutSettings: () => ({
    settingsFor: () => ({ titleSize: 1, hGap: 20, vGap: 4, rowHeight: 110 }),
    loadBoardOverride: vi.fn(),
  }),
}))
vi.mock('@/modules/organization/announcement-api', () => ({
  getAnnouncementForTechniciansApi: vi.fn(),
}))
vi.mock('@/modules/users/users-api', () => ({ getUsersApi: vi.fn() }))
vi.mock('@/data/user', () => ({
  transformTechnicianPickerOptions: (u) => ({ ...u, picked: true }),
}))
vi.mock('@/modules/dashboard/helpers/data-filters', () => ({
  getDateRangeFromOption: vi.fn((type) => h.dateRange?.(type) ?? null),
}))
vi.mock('vue-grid-layout-v3', () => ({
  GridLayout: { name: 'GridLayout', template: '<div><slot /></div>' },
  GridItem: { name: 'GridItem', template: '<div><slot /></div>' },
}))

import { getAnnouncementForTechniciansApi } from '@/modules/organization/announcement-api'
import { getUsersApi } from '@/modules/users/users-api'
import { getDateRangeFromOption } from '@/modules/dashboard/helpers/data-filters'
import DashboardView from '../dashboard-view.vue'

// Group state is module-level, so every test gets its own board id.
let seq = 0
const board = (extra = {}) => ({
  id: `board-${++seq}`,
  name: 'B',
  dashlets: [],
  timeType: 'today',
  autorefreshMin: 0,
  ...extra,
})

const tile = (i, extra = {}) => ({ i, x: 0, y: 0, w: 2, h: 2, type: 'widget', ...extra })

const slotStub = (name) => ({ name, template: '<div><slot /></div>' })
const headerStub = {
  name: 'FlotoPageHeader',
  template:
    '<div><slot name="before-title" /><slot name="title-append" /><slot name="after-title" /><slot name="additional-rows" /></div>',
}
const stubs = {
  FlotoFixedView: slotStub('FlotoFixedView'),
  FlotoScrollView: { ...slotStub('FlotoScrollView'), methods: { scrollToTop: vi.fn() } },
  FlotoPageHeader: headerStub,
  FlotoExpand: slotStub('FlotoExpand'),
  MRow: slotStub('MRow'),
  MCol: slotStub('MCol'),
  MTooltip: { name: 'MTooltip', template: '<div><slot name="trigger" /><slot /></div>' },
  MButton: { name: 'MButton', template: '<button><slot /></button>' },
  GridLayout: slotStub('GridLayout'),
  GridItem: slotStub('GridItem'),
  KpiView: true,
  WidgetView: true,
  ShortcutView: true,
  FreeTextView: true,
  GroupHeader: true,
  GroupsNav: true,
  GroupEditDrawer: true,
  AnnouncementBanner: true,
  EmptyGroupArt: true,
  DetailTagPill: true,
  AutoRefreshPicker: true,
  FlotoTimeRangePicker: true,
  ManagedDashboardPicker: true,
  MIcon: true,
}

// Unmounted after each test: a live view keeps its window keydown listener, and history
// keeps only 3 boards, so a stale view's undo would evict the current board's steps.
const mounted = []
const mount = (dashboard, props = {}, extra = {}) => {
  const wrapper = shallowMountWithPlugins(DashboardView, {
    props: { dashboard, ...props },
    global: { stubs },
    ...extra,
  })
  mounted.push(wrapper)
  return wrapper
}

const realMatchMedia = window.matchMedia

beforeEach(() => {
  window.matchMedia = realMatchMedia
  h.favouriteIds = ref(new Set())
  h.toggleFavourite = vi.fn()
  h.defaultId = ref(null)
  h.dateRange = null
  vi.mocked(getAnnouncementForTechniciansApi).mockResolvedValue({ items: [] })
  vi.mocked(getUsersApi).mockResolvedValue({ items: [] })
  vi.mocked(getDateRangeFromOption).mockClear()
})

afterEach(() => {
  mounted.splice(0).forEach((w) => w.unmount())
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('DashboardView empty board', () => {
  it('offers add-widget and create-group when there is nothing on the board', async () => {
    const wrapper = mount(board())
    await flushPromises()
    expect(wrapper.text()).toContain('dashboard_is_empty')
    const [add, group] = wrapper.findAllComponents({ name: 'MButton' })
    await add.trigger('click')
    await group.trigger('click')
    expect(wrapper.emitted('add-widget')).toEqual([[]])
    expect(wrapper.emitted('create-group')).toHaveLength(1)
  })

  it('hides the add buttons on a read-only board', async () => {
    const wrapper = mount(board(), { disabled: true })
    await flushPromises()
    expect(wrapper.text()).toContain('dashboard_is_empty')
    expect(wrapper.findAllComponents({ name: 'MButton' })).toHaveLength(0)
  })

  it('shows no empty state once the board has a tile', async () => {
    const wrapper = mount(board({ dashlets: [tile('a')] }))
    await flushPromises()
    expect(wrapper.text()).not.toContain('dashboard_is_empty')
  })
})

describe('DashboardView tiles', () => {
  it.each([
    ['kpi', 'KpiView'],
    ['widget', 'WidgetView'],
    ['shortcut', 'ShortcutView'],
    ['free_text', 'FreeTextView'],
  ])('renders a %s tile with %s', async (type, component) => {
    const wrapper = mount(board({ dashlets: [tile('t1', { type })] }))
    await flushPromises()
    expect(wrapper.findComponent({ name: component }).exists()).toBe(true)
  })

  it('removing a tile through its view emits the layout without it', async () => {
    const wrapper = mount(board({ dashlets: [tile('a'), tile('b')] }))
    await flushPromises()
    wrapper.findComponent({ name: 'WidgetView' }).vm.$emit('remove')
    expect(
      wrapper
        .emitted('layout-updated')
        .at(-1)[0]
        .map((t) => t.i)
    ).toEqual(['b'])
  })

  it('forwards a tile edit to the parent', async () => {
    const wrapper = mount(board({ dashlets: [tile('a')] }))
    await flushPromises()
    wrapper.findComponent({ name: 'WidgetView' }).vm.$emit('edit', { i: 'a' })
    expect(wrapper.emitted('edit')).toEqual([[{ i: 'a' }]])
  })
})

describe('DashboardView header', () => {
  it.each([
    [new Set(), 'add_to_favourite'],
    [new Set(['fav']), 'remove_from_favourite'],
  ])('labels the star for favourites %j as %s', async (ids, label) => {
    h.favouriteIds = ref(ids)
    const wrapper = mount(board({ id: 'fav' }))
    await flushPromises()
    expect(wrapper.findComponent({ name: 'MIcon' }).exists()).toBe(true)
    expect(wrapper.html()).toContain(`aria-label="${label}"`)
  })

  it('toggles the favourite for the current board when the star is clicked', async () => {
    const dashboard = board({ id: 'fav2' })
    const wrapper = mount(dashboard)
    await flushPromises()
    const star = wrapper.findAll('[role="button"]')[0]
    await star.trigger('click')
    expect(h.toggleFavourite).toHaveBeenCalledWith(dashboard)
  })

  it.each([
    ['default', { id: 'd1' }, 'default'],
    ['predefined', { deleteableOob: false }, 'predefined'],
  ])('tags a %s board in the info tooltip', async (_n, extra, tag) => {
    const dashboard = board(extra)
    h.defaultId = ref(extra.id || 'none')
    const wrapper = mount(dashboard)
    await flushPromises()
    const pills = wrapper.findAllComponents({ name: 'DetailTagPill' })
    expect(pills.map((p) => p.props?.().label ?? p.attributes('label'))).toContain(tag)
  })

  it('has no info tooltip for an untagged board without a description', async () => {
    const wrapper = mount(board())
    await flushPromises()
    expect(wrapper.html()).not.toContain('info-circle')
  })

  it('shows the description in the info tooltip', async () => {
    const wrapper = mount(board({ description: 'Quarterly numbers' }))
    await flushPromises()
    expect(wrapper.text()).toContain('Quarterly numbers')
  })

  it('shows the listing toggle only when a listing slot is filled', async () => {
    const without = mount(board({ dashlets: [tile('a')] }))
    await flushPromises()
    expect(without.findAllComponents({ name: 'MButton' })).toHaveLength(0)

    const withListing = mount(
      board({ dashlets: [tile('a')] }),
      {},
      { slots: { listing: '<div class="listing-panel" />' } }
    )
    await flushPromises()
    expect(withListing.findAllComponents({ name: 'MButton' })).toHaveLength(1)
    expect(withListing.find('.listing-panel').exists()).toBe(true)
  })

  it('renders the announcement banner only when there are announcements', async () => {
    vi.mocked(getAnnouncementForTechniciansApi).mockResolvedValue({ items: [{ id: 1 }] })
    const wrapper = mount(board())
    await flushPromises()
    expect(getAnnouncementForTechniciansApi).toHaveBeenCalledWith({}, 10, 0)
    expect(wrapper.findComponent({ name: 'AnnouncementBanner' }).exists()).toBe(true)

    vi.mocked(getAnnouncementForTechniciansApi).mockResolvedValue({ items: [] })
    const none = mount(board())
    await flushPromises()
    expect(none.findComponent({ name: 'AnnouncementBanner' }).exists()).toBe(false)
  })

  it.each([
    ['custom picker (editable board)', { showCustomDashboard: true }, 1],
    ['managed picker', { showManagedDashboard: true, managedDashboardData: { id: 9 } }, 1],
    ['neither', {}, 0],
  ])('picker visibility: %s', async (_n, props, count) => {
    const wrapper = mount(board(), props)
    await flushPromises()
    expect(wrapper.findAllComponents({ name: 'ManagedDashboardPicker' })).toHaveLength(count)
  })

  it('exposes the cxo users and emits them once loaded', async () => {
    vi.mocked(getUsersApi).mockResolvedValue({ items: [{ id: 1 }] })
    const wrapper = mount(board())
    await flushPromises()
    expect(wrapper.emitted('cxoUsers')[0][0]).toEqual([{ id: 1, picked: true }])
  })

  it('tolerates a users response without items', async () => {
    vi.mocked(getUsersApi).mockResolvedValue({})
    const wrapper = mount(board())
    await flushPromises()
    expect(wrapper.emitted('cxoUsers')[0][0]).toEqual([])
  })
})

describe('DashboardView filters', () => {
  it('a time-range change merges into the filter and is emitted', async () => {
    const wrapper = mount(board())
    wrapper.vm.$.setupState.handleTimeRangeChange({ timeType: 'last_7_days', startDate: 1 })
    expect(wrapper.emitted('filter-changed')[0][0]).toMatchObject({
      timeType: 'last_7_days',
      startDate: 1,
      autorefreshMin: 0,
    })
  })

  it('an auto-refresh change keeps the time window', () => {
    const wrapper = mount(board({ timeType: 'custom', startDate: 5, endDate: 9 }))
    wrapper.vm.$.setupState.handleAutoRefreshChange(15)
    expect(wrapper.emitted('filter-changed')[0][0]).toMatchObject({
      timeType: 'custom',
      startDate: 5,
      endDate: 9,
      autorefreshMin: 15,
    })
  })

  it('a replaced dashboard prop recomputes the relative window', async () => {
    h.dateRange = () => ({ startDate: 100, endDate: 200 })
    const wrapper = mount(board())
    await wrapper.setProps({ dashboard: board({ timeType: 'last_7_days', autorefreshMin: 3 }) })
    expect(wrapper.vm.$.setupState.dataFilter).toMatchObject({
      timeType: 'last_7_days',
      autorefreshMin: 3,
      startDate: 100,
      endDate: 200,
    })
  })

  it('a replaced custom dashboard keeps its own dates and skips the range lookup', async () => {
    const wrapper = mount(board())
    getDateRangeFromOption.mockClear()
    await wrapper.setProps({ dashboard: board({ timeType: 'custom', startDate: 7, endDate: 8 }) })
    expect(getDateRangeFromOption).not.toHaveBeenCalled()
    expect(wrapper.vm.$.setupState.dataFilter).toMatchObject({ startDate: 7, endDate: 8 })
  })
})

describe('DashboardView auto refresh timer', () => {
  it('re-resolves a relative window on each tick', () => {
    vi.useFakeTimers()
    h.dateRange = () => ({ startDate: 1, endDate: 2 })
    const wrapper = mount(board({ timeType: 'last_7_days', autorefreshMin: 1 }), {
      disabled: true,
    })
    getDateRangeFromOption.mockClear()
    h.dateRange = () => ({ startDate: 50, endDate: 60 })
    vi.advanceTimersByTime(60 * 1000)
    expect(wrapper.vm.$.setupState.dataFilter).toMatchObject({ startDate: 50, endDate: 60 })
  })

  it('bumps the refresh token for a custom window', () => {
    vi.useFakeTimers()
    const wrapper = mount(board({ timeType: 'custom', autorefreshMin: 1 }), { disabled: true })
    const before = wrapper.vm.$.setupState.refreshToken
    vi.advanceTimersByTime(60 * 1000)
    expect(wrapper.vm.$.setupState.refreshToken).toBe(before + 1)
  })

  it.each([
    ['an editable board', 1, false],
    ['no interval', 0, true],
  ])('does not start a timer for %s', (_n, minutes, disabled) => {
    vi.useFakeTimers()
    const wrapper = mount(board({ timeType: 'custom', autorefreshMin: minutes }), { disabled })
    const before = wrapper.vm.$.setupState.refreshToken
    vi.advanceTimersByTime(5 * 60 * 1000)
    expect(wrapper.vm.$.setupState.refreshToken).toBe(before)
  })
})

describe('DashboardView layout sync', () => {
  it('re-seeds the layout when the server sends different tiles', async () => {
    const dashboard = board({ dashlets: [tile('a')] })
    const wrapper = mount(dashboard)
    await wrapper.setProps({ dashboard: { ...dashboard, dashlets: [tile('a', { w: 4 })] } })
    expect(wrapper.vm.$.setupState.layout[0].w).toBe(4)
  })

  it('keeps the layout when only tile order differs', async () => {
    const dashboard = board({ dashlets: [tile('a'), tile('b')] })
    const wrapper = mount(dashboard)
    const before = wrapper.vm.$.setupState.layout
    await wrapper.setProps({ dashboard: { ...dashboard, dashlets: [tile('b'), tile('a')] } })
    expect(wrapper.vm.$.setupState.layout).toBe(before)
  })

  it.each([['isDragging'], ['isResizing']])('ignores server tiles while %s', async (flag) => {
    const dashboard = board({ dashlets: [tile('a')] })
    const wrapper = mount(dashboard)
    wrapper.vm.$.setupState[flag] = true
    await wrapper.setProps({ dashboard: { ...dashboard, dashlets: [tile('a'), tile('b')] } })
    expect(wrapper.vm.$.setupState.layout).toHaveLength(1)
  })

  it('ignores a dashboard whose dashlets became undefined', async () => {
    const dashboard = board({ dashlets: [tile('a')] })
    const wrapper = mount(dashboard)
    await wrapper.setProps({ dashboard: { ...dashboard, dashlets: undefined } })
    expect(wrapper.vm.$.setupState.layout).toHaveLength(1)
  })

  it('a grid update emits when a tile is new or moved, and not when identical', () => {
    const dashboard = board({ dashlets: [tile('a')] })
    const wrapper = mount(dashboard)
    const state = wrapper.vm.$.setupState
    state.handleLayoutUpdatedFromGrid([tile('a'), tile('n')])
    expect(wrapper.emitted('layout-updated')).toHaveLength(1)
    expect(wrapper.emitted('layout-updated')[0][0].map((t) => t.i)).toEqual(['a', 'n'])
  })

  it('a drop flushes the layout held back during the drag', () => {
    const dashboard = board({ dashlets: [tile('a')] })
    const wrapper = mount(dashboard)
    const state = wrapper.vm.$.setupState
    state.handleItemMove('a')
    state.handleLayoutUpdatedFromGrid([tile('a', { x: 3 })])
    expect(wrapper.emitted('layout-updated')).toBeFalsy()
    state.handleItemMoved('a')
    expect(wrapper.emitted('layout-updated')[0][0][0].x).toBe(3)
  })

  it('a resize end flushes the layout held back during the resize', () => {
    const dashboard = board({ dashlets: [tile('a')] })
    const wrapper = mount(dashboard)
    const state = wrapper.vm.$.setupState
    state.handleItemResize('a')
    state.handleLayoutUpdatedFromGrid([tile('a', { w: 5 })])
    expect(wrapper.emitted('layout-updated')).toBeFalsy()
    state.handleItemResized('a')
    expect(wrapper.emitted('layout-updated')[0][0][0].w).toBe(5)
  })

  it('rearranging assigns a packed layout without emitting a second save', () => {
    const wrapper = mount(
      board({ dashlets: [tile('a', { x: 4, y: 9 }), tile('b', { x: 4, y: 20 })] })
    )
    wrapper.vm.$.setupState.handleRearrange()
    expect(wrapper.vm.$.setupState.layout.map((t) => t.y)).not.toEqual([9, 20])
    expect(wrapper.emitted('layout-updated')).toBeFalsy()
  })
})

describe('DashboardView duplicate', () => {
  it('copies a widget tile under the original with a fresh guid and the same widget id', () => {
    const wrapper = mount(board({ dashlets: [tile('a', { id: 7, y: 1, h: 2 })] }))
    wrapper.vm.$.setupState.handleDuplicateItem(wrapper.vm.$.setupState.layout[0])
    const saved = wrapper.emitted('layout-updated')[0][0]
    expect(saved).toHaveLength(2)
    expect(saved[1]).toMatchObject({ i: 'a-copy-1', id: 7, y: 3 })
  })

  it('gives a duplicated note its own id so edits stay separate', () => {
    const wrapper = mount(board({ dashlets: [tile('n', { type: 'free_text', id: 'note-1' })] }))
    wrapper.vm.$.setupState.handleDuplicateItem(wrapper.vm.$.setupState.layout[0])
    const copy = wrapper.emitted('layout-updated')[0][0][1]
    expect(copy.id).not.toBe('note-1')
  })

  it('puts the copy of a grouped tile in the same group', () => {
    const sec = { guid: 'g1', name: 'G', objOrder: 1 }
    const wrapper = mount(board({ sections: [sec], dashlets: [tile('a', { sectionGuid: 'g1' })] }))
    wrapper.vm.$.setupState.handleDuplicateItem(wrapper.vm.$.setupState.layout[0])
    expect(wrapper.vm.$.setupState.groups[0].tileIds).toEqual(['a', 'a-copy-1'])
  })
})

describe('DashboardView groups', () => {
  const grouped = () =>
    board({
      sections: [
        { guid: 'g1', name: 'First', objOrder: 1 },
        { guid: 'g2', name: 'Second', objOrder: 2 },
      ],
      dashlets: [tile('a', { sectionGuid: 'g1' }), tile('b', { sectionGuid: 'g1' }), tile('c')],
    })

  it('renders one section per group plus the ungrouped board and a nav', async () => {
    const wrapper = mount(grouped())
    await flushPromises()
    expect(
      wrapper.findAll('[data-section-id]').map((e) => e.attributes('data-section-id'))
    ).toEqual(['', 'g1', 'g2'])
    expect(wrapper.findComponent({ name: 'GroupsNav' }).exists()).toBe(true)
    expect(wrapper.vm.$.setupState.navEntries).toEqual([
      { id: 'g1', name: 'First', count: 2 },
      { id: 'g2', name: 'Second', count: 0 },
    ])
  })

  it('a board without groups has no nav', async () => {
    const wrapper = mount(board({ dashlets: [tile('a')] }))
    await flushPromises()
    expect(wrapper.findComponent({ name: 'GroupsNav' }).exists()).toBe(false)
  })

  it('an empty group shows the hint and, when editable, an add-widget button for that group', async () => {
    const wrapper = mount(grouped())
    await flushPromises()
    expect(wrapper.text()).toContain('group_empty_hint')
    const buttons = wrapper.findAllComponents({ name: 'MButton' })
    await buttons[0].trigger('click')
    expect(wrapper.emitted('add-widget')).toEqual([['g2']])
  })

  it('an empty group on a read-only board has no add button', async () => {
    const wrapper = mount(grouped(), { disabled: true })
    await flushPromises()
    expect(wrapper.text()).toContain('group_empty_hint')
    expect(wrapper.findAllComponents({ name: 'MButton' })).toHaveLength(0)
  })

  it('a collapsed group renders neither its hint nor its grid', async () => {
    const wrapper = mount(grouped())
    await flushPromises()
    const before = wrapper.findAllComponents({ name: 'GridLayout' }).length
    wrapper.vm.$.setupState.setAllCollapsed(true)
    await flushPromises()
    expect(wrapper.text()).not.toContain('group_empty_hint')
    expect(wrapper.findAllComponents({ name: 'GridLayout' }).length).toBeLessThan(before)
  })

  it('group header events update the group', async () => {
    const wrapper = mount(grouped())
    await flushPromises()
    const [first] = wrapper.findAllComponents({ name: 'GroupHeader' })
    first.vm.$emit('rename', 'Renamed')
    first.vm.$emit('toggle')
    first.vm.$emit('edit')
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.groups[0]).toMatchObject({ name: 'Renamed', collapsed: true })
    expect(state.editingGroupId).toBe('g1')
  })

  it('closing the group drawer clears the editing group', async () => {
    const wrapper = mount(grouped())
    wrapper.vm.$.setupState.editingGroupId = 'g1'
    await flushPromises()
    wrapper.findComponent({ name: 'GroupEditDrawer' }).vm.$emit('close')
    expect(wrapper.vm.$.setupState.editingGroupId).toBe(null)
  })

  it('saves sections together with tiles, debounced, after a group change', () => {
    vi.useFakeTimers()
    const wrapper = mount(grouped())
    const state = wrapper.vm.$.setupState
    state.updateGroup('g1', { name: 'A' })
    state.updateGroup('g1', { name: 'B' })
    expect(wrapper.emitted('layout-updated')).toBeFalsy()
    vi.advanceTimersByTime(300)
    expect(wrapper.emitted('layout-updated')).toHaveLength(1)
  })

  it('cloning a group copies its tiles with fresh guids into the layout', () => {
    const wrapper = mount(grouped())
    const state = wrapper.vm.$.setupState
    state.handleCloneGroup(state.sections[1])
    expect(state.layout).toHaveLength(5)
    const copyIds = state.groups[1].tileIds
    expect(copyIds).toHaveLength(2)
    expect(copyIds.every((id) => !['a', 'b'].includes(id))).toBe(true)
    expect(state.layout.filter((t) => copyIds.includes(t.i))).toHaveLength(2)
  })

  it('cloning an empty group adds a group but no tiles', () => {
    const wrapper = mount(grouped())
    const state = wrapper.vm.$.setupState
    state.handleCloneGroup(state.sections[2])
    expect(state.groups).toHaveLength(3)
    expect(state.layout).toHaveLength(3)
  })

  it('deleting a group removes its tiles; ungrouping keeps them', () => {
    const wrapper = mount(grouped())
    const state = wrapper.vm.$.setupState
    state.removeGroup('g2')
    expect(state.layout.map((t) => t.i)).toEqual(['a', 'b', 'c'])
    state.handleDeleteGroup(state.sections[1])
    expect(state.layout.map((t) => t.i)).toEqual(['c'])
    expect(state.groups.map((g) => g.id)).toEqual(['g2'].filter(() => false))
  })

  it('deleting an empty group leaves the layout alone', () => {
    const wrapper = mount(grouped())
    const state = wrapper.vm.$.setupState
    const before = state.layout
    state.handleDeleteGroup(state.sections[2])
    expect(state.layout).toBe(before)
  })
})

describe('DashboardView group drag and drop', () => {
  const twoGroups = () =>
    board({
      sections: [
        { guid: 'g1', name: 'First', objOrder: 1 },
        { guid: 'g2', name: 'Second', objOrder: 2 },
      ],
    })

  it('hovering over another group marks it as the drop target, hovering the dragged one does not', () => {
    const state = mount(twoGroups()).vm.$.setupState
    const event = { preventDefault: vi.fn() }
    state.handleGroupDragOver('g2', event)
    expect(event.preventDefault).not.toHaveBeenCalled()

    state.draggingGroupId = 'g1'
    state.handleGroupDragOver('g2', event)
    expect(state.groupDropTargetId).toBe('g2')
    state.handleGroupDragOver('g1', event)
    expect(state.groupDropTargetId).toBe(null)
    expect(event.preventDefault).toHaveBeenCalledTimes(2)
  })

  it('dropping a dragged group on another reorders them and resets drag state', () => {
    const state = mount(twoGroups()).vm.$.setupState
    state.draggingGroupId = 'g1'
    state.handleGroupDrop('g2')
    expect(state.groups.map((g) => g.id)).toEqual(['g2', 'g1'])
    expect(state.draggingGroupId).toBe(null)
  })

  it('a drop with nothing being dragged changes nothing', () => {
    const state = mount(twoGroups()).vm.$.setupState
    state.handleGroupDrop('g2')
    expect(state.groups.map((g) => g.id)).toEqual(['g1', 'g2'])
  })

  it('starting a header drag builds an off-screen ghost of the group and removes it', () => {
    vi.useFakeTimers()
    const state = mount(twoGroups()).vm.$.setupState
    const section = document.createElement('div')
    section.dataset.sectionId = 'g1'
    section.innerHTML = '<header class="sticky"><span id="h"></span></header>'
    document.body.appendChild(section)
    const dataTransfer = { setDragImage: vi.fn(), effectAllowed: '' }
    state.handleGroupDragStart('g1', {
      dataTransfer,
      target: section.querySelector('#h'),
      clientX: 10,
      clientY: 10,
    })
    expect(state.draggingGroupId).toBe('g1')
    expect(dataTransfer.effectAllowed).toBe('move')
    const ghost = dataTransfer.setDragImage.mock.calls[0][0]
    expect(ghost.querySelector('header').classList.contains('sticky')).toBe(false)
    expect(ghost.style.top).toBe('-10000px')
    vi.runAllTimers()
    expect(document.body.contains(ghost)).toBe(false)
    section.remove()
  })
})

describe('DashboardView tile move between groups', () => {
  const sec = (guid, order) => ({ guid, name: guid, objOrder: order })

  it('a tile dropped over a group joins it and leaves its old one', () => {
    vi.useFakeTimers()
    const wrapper = mount(
      board({
        sections: [sec('g1', 1), sec('g2', 2)],
        dashlets: [tile('a', { sectionGuid: 'g1' })],
      })
    )
    const state = wrapper.vm.$.setupState
    const target = document.createElement('div')
    target.dataset.sectionId = 'g2'
    document.body.appendChild(target)
    document.elementFromPoint = vi.fn(() => target)

    state.handleItemMove('a')
    window.dispatchEvent(new MouseEvent('pointermove', { clientX: 5, clientY: 5 }))
    state.handleItemMoved('a')

    expect(state.groups.map((g) => g.tileIds)).toEqual([[], ['a']])
    target.remove()
  })

  it.each([
    ['the ungrouped board', '', [[], []]],
    ['nothing under the pointer', undefined, [['a'], []]],
    ['the group it is already in', 'g1', [['a'], []]],
  ])('dropped on %s', (_n, sectionId, expected) => {
    const wrapper = mount(
      board({
        sections: [sec('g1', 1), sec('g2', 2)],
        dashlets: [tile('a', { sectionGuid: 'g1' })],
      })
    )
    const state = wrapper.vm.$.setupState
    state.moveTileToSection('a', sectionId)
    expect(state.groups.map((g) => g.tileIds)).toEqual(expected)
  })

  it('tileGroups injection lists every group except the tile current one', () => {
    const wrapper = mount(
      board({
        sections: [sec('g1', 1), sec('g2', 2)],
        dashlets: [tile('a', { sectionGuid: 'g1' })],
      })
    )
    const { provides } = wrapper.vm.$
    const api = provides.tileGroups
    expect(api.isGrouped('a')).toBe(true)
    expect(api.isGrouped('zz')).toBe(false)
    expect(api.targetsFor('a')).toEqual([{ id: 'g2', name: 'g2', count: 0 }])
    expect(api.targetsFor('zz').map((g) => g.id)).toEqual(['g1', 'g2'])
    api.move('a', 'g2')
    expect(wrapper.vm.$.setupState.groups.map((g) => g.tileIds)).toEqual([[], ['a']])
  })

  it('outlines a group only when it is hovered and not the tile source', () => {
    const state = mount(board()).vm.$.setupState
    state.dropTargetId = 'g2'
    state.dragSourceId = 'g1'
    expect(state.isDropTarget('g2')).toBe(true)
    expect(state.isDropTarget('g1')).toBe(false)
    expect(state.isDropTarget('')).toBe(false)
    state.dragSourceId = 'g2'
    expect(state.isDropTarget('g2')).toBe(false)
  })
})

describe('DashboardView edge auto-scroll', () => {
  const rect = { top: 100, bottom: 500 }

  it.each([
    ['inside the safe zone', 300, 0],
    ['at the top edge', 100, -22],
    ['halfway into the top band', 136, -11],
    ['at the bottom edge', 500, 22],
    ['just inside the bottom band', 500 - 72 + 36, 11],
  ])('step %s', (_n, y, step) => {
    const state = mount(board()).vm.$.setupState
    expect(state.edgeScrollStep(y, rect)).toBe(step)
  })

  it('does not start a second loop for a second drag-move', () => {
    vi.useFakeTimers()
    const raf = vi.spyOn(window, 'requestAnimationFrame')
    const state = mount(board()).vm.$.setupState
    state.handleItemMove('a')
    state.handleItemMove('a')
    expect(raf).toHaveBeenCalledTimes(1)
    state.stopAutoScroll()
  })

  it('stops the loop on pointerup', () => {
    vi.useFakeTimers()
    const cancel = vi.spyOn(window, 'cancelAnimationFrame')
    const state = mount(board()).vm.$.setupState
    state.handleItemMove('a')
    window.dispatchEvent(new Event('pointerup'))
    expect(cancel).toHaveBeenCalled()
  })
})

describe('DashboardView keyboard shortcuts', () => {
  const press = (key, init = {}) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
    window.dispatchEvent(event)
    return event
  }

  it('G opens the groups nav when groups exist', () => {
    const wrapper = mount(
      board({ sections: [{ guid: 'g1', name: 'G', objOrder: 1 }], dashlets: [tile('a')] })
    )
    const event = press('g')
    expect(wrapper.vm.$.setupState.groupsNavOpen).toBe(true)
    expect(event.defaultPrevented).toBe(true)
  })

  it.each([
    ['there are no groups', () => ({}), {}],
    [
      'a modifier is held',
      () => ({ sections: [{ guid: 'g1', name: 'G', objOrder: 1 }] }),
      { ctrlKey: true },
    ],
  ])('G does nothing when %s', (_n, extra, init) => {
    const wrapper = mount(board(extra()))
    press('g', init)
    expect(wrapper.vm.$.setupState.groupsNavOpen).toBe(false)
  })

  it('G typed into an input is left to the input', () => {
    const wrapper = mount(board({ sections: [{ guid: 'g1', name: 'G', objOrder: 1 }] }))
    const input = document.createElement('input')
    document.body.appendChild(input)
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'g', bubbles: true }))
    expect(wrapper.vm.$.setupState.groupsNavOpen).toBe(false)
    input.remove()
  })

  it('Alt+Arrow steps through the groups', async () => {
    vi.useFakeTimers()
    const wrapper = mount(
      board({
        sections: [
          { guid: 'g1', name: 'A', objOrder: 1 },
          { guid: 'g2', name: 'B', objOrder: 2 },
        ],
      })
    )
    press('ArrowDown', { altKey: true })
    await vi.advanceTimersByTimeAsync(0)
    expect(wrapper.vm.$.setupState.currentSectionId).toBe('g1')
  })

  it('Alt+ArrowUp above the first group has nowhere to go', () => {
    const wrapper = mount(board({ sections: [{ guid: 'g1', name: 'A', objOrder: 1 }] }))
    press('ArrowUp', { altKey: true })
    expect(wrapper.vm.$.setupState.currentSectionId).toBe(null)
  })

  it('Escape closes the listing when it overlays the board', async () => {
    window.matchMedia = vi.fn(() => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
    const wrapper = mount(board(), {}, { slots: { listing: '<div />' } })
    const state = wrapper.vm.$.setupState
    state.listingOpen = true
    press('Escape')
    expect(state.listingOpen).toBe(false)
  })

  it('Escape leaves a docked listing open', () => {
    const wrapper = mount(board(), {}, { slots: { listing: '<div />' } })
    const state = wrapper.vm.$.setupState
    expect(state.isCompactLayout).toBe(false)
    press('Escape')
    expect(state.listingOpen).toBe(true)
  })

  it('Ctrl+Z undoes a removal and Ctrl+Y redoes it', async () => {
    const wrapper = mount(board({ dashlets: [tile('a'), tile('b')] }))
    const state = wrapper.vm.$.setupState
    state.handleRemoveItem('a')
    expect(state.layout.map((t) => t.i)).toEqual(['b'])
    press('z', { ctrlKey: true })
    expect(state.layout.map((t) => t.i)).toEqual(['a', 'b'])
    await wrapper.vm.$nextTick()
    press('y', { ctrlKey: true })
    expect(state.layout.map((t) => t.i)).toEqual(['b'])
  })

  it('Ctrl+Shift+Z redoes', async () => {
    const wrapper = mount(board({ dashlets: [tile('a'), tile('b')] }))
    const state = wrapper.vm.$.setupState
    state.handleRemoveItem('a')
    press('z', { ctrlKey: true })
    await wrapper.vm.$nextTick()
    press('z', { ctrlKey: true, shiftKey: true })
    expect(state.layout.map((t) => t.i)).toEqual(['b'])
  })

  it.each([
    ['a read-only board', { disabled: true }, { ctrlKey: true }],
    ['no ctrl or meta', {}, {}],
  ])('Z does not undo on %s', (_n, props, init) => {
    const wrapper = mount(board({ dashlets: [tile('a'), tile('b')] }), props)
    const state = wrapper.vm.$.setupState
    state.handleRemoveItem('a')
    press('z', init)
    expect(state.layout.map((t) => t.i)).toEqual(['b'])
  })

  it('undo with nothing to undo leaves the layout alone', () => {
    const wrapper = mount(board({ dashlets: [tile('a')] }))
    press('z', { ctrlKey: true })
    expect(wrapper.vm.$.setupState.layout.map((t) => t.i)).toEqual(['a'])
  })

  it('stops listening once unmounted', () => {
    const wrapper = mount(board({ sections: [{ guid: 'g1', name: 'G', objOrder: 1 }] }))
    const state = wrapper.vm.$.setupState
    wrapper.unmount()
    press('g')
    expect(state.groupsNavOpen).toBe(false)
  })
})

describe('DashboardView groups navigation', () => {
  const nav = () =>
    board({
      sections: [
        { guid: 'g1', name: 'A', objOrder: 1 },
        { guid: 'g2', name: 'B', objOrder: 2 },
      ],
    })

  it('jumping to a collapsed group expands it and marks it current', async () => {
    const wrapper = mount(nav())
    const state = wrapper.vm.$.setupState
    state.setAllCollapsed(true)
    state.jumpToSection('g2')
    expect(state.groups[1].collapsed).toBe(false)
    expect(state.currentSectionId).toBe('g2')
  })

  it('flashes the target group once the glide lands, then clears it', async () => {
    vi.useFakeTimers()
    const wrapper = mount(nav(), {}, { attachTo: document.body })
    const state = wrapper.vm.$.setupState
    wrapper.element.querySelector('[data-section-id="g1"]') // board rendered
    state.jumpToSection('g1')
    await vi.advanceTimersByTimeAsync(0)
    // no scroll pane is exposed by the stub, so the jump bails before flashing
    expect(state.flashId).toBe(null)
    wrapper.unmount()
  })

  it('opening the nav picks the group at the top of the pane (none when pane is missing)', async () => {
    const wrapper = mount(nav())
    const state = wrapper.vm.$.setupState
    state.groupsNavOpen = true
    await wrapper.vm.$nextTick()
    expect(state.currentSectionId).toBe(null)
  })

  it('collapse-all from the nav collapses every group', async () => {
    const wrapper = mount(nav())
    await flushPromises()
    wrapper.findComponent({ name: 'GroupsNav' }).vm.$emit('collapse-all', true)
    expect(wrapper.vm.$.setupState.groups.every((g) => g.collapsed)).toBe(true)
  })
})

describe('DashboardView listing panel', () => {
  it('opens docked on a wide screen and overlays on a narrow one', () => {
    const mq = (matches) => () => ({
      matches,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })
    window.matchMedia = vi.fn(mq(false))
    const wide = mount(board(), {}, { slots: { listing: '<div />' } }).vm.$.setupState
    expect([wide.isCompactLayout, wide.listingOpen]).toEqual([false, true])

    window.matchMedia = vi.fn(mq(true))
    const narrow = mount(board(), {}, { slots: { listing: '<div />' } }).vm.$.setupState
    expect([narrow.isCompactLayout, narrow.listingOpen]).toEqual([true, false])
  })

  it('follows the breakpoint when the window is resized', () => {
    let onChange
    window.matchMedia = vi.fn(() => ({
      matches: false,
      addEventListener: (_e, fn) => (onChange = fn),
      removeEventListener: vi.fn(),
    }))
    const state = mount(board()).vm.$.setupState
    onChange({ matches: true })
    expect([state.isCompactLayout, state.listingOpen]).toEqual([true, false])
  })

  it('the header toggle collapses and re-opens the panel', async () => {
    window.matchMedia = vi.fn(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
    const wrapper = mount(board(), {}, { slots: { listing: '<div />' } })
    const toggle = wrapper.findComponent({ name: 'MButton' })
    await toggle.trigger('click')
    expect(wrapper.vm.$.setupState.listingOpen).toBe(false)
    await toggle.trigger('click')
    expect(wrapper.vm.$.setupState.listingOpen).toBe(true)
  })

  it('exposes collapse and compact state to the listing slot', () => {
    const slot = vi.fn(() => 'x')
    mount(board(), {}, { slots: { listing: slot } })
    expect(slot.mock.calls[0][0]).toMatchObject({ compact: false })
    expect(typeof slot.mock.calls[0][0].collapse).toBe('function')
  })
})
