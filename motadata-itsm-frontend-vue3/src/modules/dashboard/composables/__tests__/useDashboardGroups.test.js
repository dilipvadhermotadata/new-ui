import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import {
  useDashboardGroups,
  groupStyleVars,
  hydrateGroups,
  sectionsPayload,
  registerGroupsSaver,
  cancelScheduledGroupsSave,
} from '../useDashboardGroups'

describe('useDashboardGroups', () => {
  let api
  beforeEach(() => {
    localStorage.clear()
    hydrateGroups({ id: 'd1', sections: [], dashlets: [] })
    api = useDashboardGroups(() => 'd1')
  })

  afterEach(() => {
    cancelScheduledGroupsSave('d1')
    vi.useRealTimers()
  })

  it('moves a tile out of its old group when regrouped, and finds it again', () => {
    const a = api.createGroup(['t1', 't2'])
    const b = api.createGroup(['t2'])
    expect(api.groupOf('t2').id).toBe(b.id)
    expect(api.groupOf('t1').id).toBe(a.id)
    expect(api.groups.value.map((g) => g.name)).toEqual(['New group 1', 'New group 2'])
  })

  it('hydrates from the server sections and the tiles sectionGuid, in objOrder', () => {
    hydrateGroups({
      id: 'd1',
      sections: [
        { guid: 's2', name: 'Two', objOrder: 2, timeType: null },
        { guid: 's1', name: 'One', objOrder: 1, timeType: 'custom', startDate: 1, endDate: 2 },
      ],
      dashlets: [
        { i: 't1', sectionGuid: 's1' },
        { i: 't2', sectionGuid: null },
      ],
    })
    expect(api.groups.value.map((g) => g.id)).toEqual(['s1', 's2'])
    expect(api.groups.value[0]).toMatchObject({
      tileIds: ['t1'],
      dateFilter: { timeType: 'custom', startDate: 1, endDate: 2 },
    })
    expect(api.groups.value[1].dateFilter).toBeNull()
  })

  it('builds the save payload: sections in display order, tiles stamped with theirs', () => {
    const a = api.createGroup(['t1'], 'Ops')
    api.updateGroup(a.id, { dateFilter: { timeType: 'today' } })
    api.createGroup([], 'Other')
    const { dashlets, sections } = sectionsPayload('d1', [{ i: 't1' }, { i: 't2' }])
    expect(dashlets).toEqual([
      { i: 't1', sectionGuid: a.id },
      { i: 't2', sectionGuid: null },
    ])
    expect(sections.map((s) => [s.name, s.objOrder, s.timeType])).toEqual([
      ['Ops', 1, 'today'],
      ['Other', 2, null],
    ])
    expect(sectionsPayload('never-hydrated', []).sections).toBeUndefined()
  })

  it('saves board changes through the registered saver, not collapse', () => {
    vi.useFakeTimers()
    const save = vi.fn()
    const unregister = registerGroupsSaver('d1', save)
    const g = api.createGroup(['t1'])
    api.updateGroup(g.id, { name: 'Renamed' })
    vi.advanceTimersByTime(300)
    expect(save).toHaveBeenCalledTimes(1)

    api.updateGroup(g.id, { collapsed: true })
    api.setAllCollapsed(false)
    vi.advanceTimersByTime(300)
    expect(save).toHaveBeenCalledTimes(1)

    api.updateGroup(g.id, { name: 'Again' })
    cancelScheduledGroupsSave('d1')
    vi.advanceTimersByTime(300)
    expect(save).toHaveBeenCalledTimes(1)
    unregister()
  })

  it('keeps collapse in memory only, out of storage, the board style and any save', () => {
    vi.useFakeTimers()
    const g = api.createGroup(['t1'])
    cancelScheduledGroupsSave('d1')
    const save = vi.fn()
    const unregister = registerGroupsSaver('d1', save)
    api.updateGroup(g.id, { collapsed: true })
    vi.advanceTimersByTime(300)
    expect(save).not.toHaveBeenCalled()
    api.updateGroup(g.id, { collapsed: true, style: { ...g.style, bg: 'red' } })
    const [section] = sectionsPayload('d1', []).sections
    expect(section.style).toMatchObject({ bg: 'red' })
    expect(section.style).not.toHaveProperty('collapsed')
    expect(localStorage.getItem('dashboard-collapsed-groups')).toBeNull()
    unregister()

    hydrateGroups({
      id: 'd1',
      sections: [
        { guid: g.id, name: g.name, objOrder: 1, style: { bg: 'blue', collapsed: false } },
      ],
    })
    expect(api.groups.value[0]).toMatchObject({ collapsed: true, style: { bg: 'blue' } })
    expect(api.groups.value[0].style).not.toHaveProperty('collapsed')
  })

  it('dedupes added tiles and keeps names unique ignoring case', () => {
    const g = api.createGroup(['t1'], 'Ops')
    api.addTiles(g.id, ['t1', 't3'])
    expect(api.groups.value[0].tileIds).toEqual(['t1', 't3'])
    expect(api.createGroup([], 'OPS').name).toBe('OPS (2)')
    expect(useDashboardGroups(() => 'other').groups.value).toEqual([])
    api.removeGroup(g.id)
    expect(api.groupOf('t1')).toBeUndefined()
  })

  it('clones right after the source with a unique name, and reorders by drop target', () => {
    const a = api.createGroup(['t1'], 'Ops')
    api.updateGroup(a.id, { style: { ...a.style, bg: 'red' } })
    const b = api.createGroup([], 'Other')
    const copy = api.cloneGroup(a.id, ['t9'])
    const again = api.cloneGroup(a.id, [])
    expect(api.groups.value.map((g) => g.name)).toEqual([
      'Ops',
      'Copy of Ops (2)',
      'Copy of Ops',
      'Other',
    ])
    expect(copy).toMatchObject({ tileIds: ['t9'], style: { bg: 'red' } })
    expect(api.groupOf('t1').id).toBe(a.id)

    api.moveGroup(b.id, a.id)
    expect(api.groups.value[0].id).toBe(b.id)
    api.setAllCollapsed(true)
    expect(api.groups.value.every((g) => g.collapsed)).toBe(true)
    expect(again.id).not.toBe(copy.id)
  })
  it('paints a custom colour on header and flash glow, readable ink', () => {
    const vars = groupStyleVars({ style: { bg: '#7fa8d9', align: 'left' } })
    expect(vars).toMatchObject({
      '--grp-bg': '#7fa8d9',
      '--grp-line': '#7fa8d9',
      '--grp-ink': '#1a1405',
      '--grp-align': 'flex-start',
    })
    expect(groupStyleVars({ style: { bg: '#1d2a3e' } })['--grp-ink']).toBe('#fff')
    expect(groupStyleVars({ style: { bg: 'transparent' } })['--grp-line']).toBe(
      'var(--border-color)'
    )
    expect(groupStyleVars({ style: { bg: 'not-a-colour' } })['--grp-line']).toBe(
      groupStyleVars({})['--grp-line']
    )
  })
})
