import { reactive, computed } from 'vue'
import { tinycolor } from 'vue-color'
import { omit, sortBy } from 'lodash-es'
import { generateId } from '@/utils/id'
import { DEFAULT_COLOR } from '@/utils/color'

// Groups are the board's server `sections` (name, order, date window, style) and each tile's
// `sectionGuid`. Collapse is not saved anywhere: it lives in memory for the session.

// 0 = auto: the header's own 14px
export const GROUP_TITLE_SIZES = [0, 16, 24, 36, 56, 72, 88]

export const DEFAULT_GROUP_STYLE = {
  bg: '',
  size: 0,
  align: 'center',
  pad: true,
  share: 'public',
}

export const groupStyleOf = (group) => ({ ...DEFAULT_GROUP_STYLE, ...(group?.style || {}) })

const colourOf = (bg) => {
  const custom = tinycolor(bg)
  if (!bg || !custom.isValid()) return DEFAULT_COLOR
  return { bg, ink: custom.isLight() ? '#1a1405' : '#fff', clear: custom.getAlpha() === 0 }
}

/** CSS custom properties: header in the colour, border in the colour, body at 5% of it. */
export const groupStyleVars = (group) => {
  const style = groupStyleOf(group)
  const colour = colourOf(style.bg)
  return {
    '--grp-bg': colour.bg,
    '--grp-ink': colour.ink,
    // a border in a see-through colour would vanish, so it keeps the hairline
    '--grp-line': colour.clear ? 'var(--border-color)' : colour.bg,
    '--grp-title-size': `${style.size || 14}px`,
    '--grp-align': style.align === 'left' ? 'flex-start' : 'center',
  }
}

const state = reactive({ byDashboard: {} })

// one saver per board view; it writes sections and tiles together in one PATCH
const savers = new Map()
const saveTimers = new Map()

/** The board view registers how this board's sections reach the server. */
export const registerGroupsSaver = (dashboardId, save) => {
  savers.set(dashboardId, save)
  return () => {
    if (savers.get(dashboardId) === save) savers.delete(dashboardId)
  }
}

// debounced: a drop that moves a tile and reorders a group still costs one PATCH
const scheduleSave = (dashboardId) => {
  clearTimeout(saveTimers.get(dashboardId))
  saveTimers.set(
    dashboardId,
    setTimeout(() => {
      saveTimers.delete(dashboardId)
      savers.get(dashboardId)?.()
    }, 300)
  )
}

// an explicit layout save already carries the sections, so a queued one would only repeat it
export const cancelScheduledGroupsSave = (dashboardId) => {
  clearTimeout(saveTimers.get(dashboardId))
  saveTimers.delete(dashboardId)
}

/** Rebuilds a board's groups from the server's sections and the tiles' `sectionGuid`. */
export const hydrateGroups = (dashboard) => {
  if (!dashboard?.id) return
  const dashlets = dashboard.dashlets || []
  // a refetch rebuilds groups from the server, so keep what this session already collapsed
  const collapsed = new Set(
    (state.byDashboard[dashboard.id] || []).filter((g) => g.collapsed).map((g) => g.id)
  )
  state.byDashboard[dashboard.id] = sortBy(dashboard.sections || [], 'objOrder').map((s) => ({
    id: s.guid,
    name: s.name,
    dateFilter: s.timeType
      ? { timeType: s.timeType, startDate: s.startDate, endDate: s.endDate }
      : null,
    collapsed: collapsed.has(s.guid),
    style: { ...DEFAULT_GROUP_STYLE, ...omit(s.style, 'collapsed') },
    tileIds: dashlets.filter((d) => d.sectionGuid === s.guid).map((d) => d.i),
  }))
}

/** Sections in display order plus tiles stamped with theirs; no sections before hydration. */
export const sectionsPayload = (dashboardId, dashlets) => {
  const groups = state.byDashboard[dashboardId]
  if (!groups) return { dashlets, sections: undefined }
  const sectionOf = new Map(groups.flatMap((g) => g.tileIds.map((tileId) => [tileId, g.id])))
  return {
    dashlets: dashlets.map((d) => ({ ...d, sectionGuid: sectionOf.get(d.i) || null })),
    sections: groups.map((g, index) => ({
      guid: g.id,
      name: g.name,
      objOrder: index + 1,
      timeType: g.dateFilter?.timeType || null,
      startDate: g.dateFilter?.startDate,
      endDate: g.dateFilter?.endDate,
      style: { ...g.style },
    })),
  }
}

// section names are unique per board, ignoring case
const uniqueName = (groups, base, format = (n) => `${base} (${n})`) => {
  const taken = new Set(groups.map((g) => g.name.toLowerCase()))
  let name = base
  for (let n = 2; taken.has(name.toLowerCase()); n++) name = format(n)
  return name
}

/**
 * Collapsible widget groups for one dashboard. Membership is a list of tile guids on the
 * group; a tile removed from the board simply stops matching, so nothing needs pruning.
 */
export function useDashboardGroups(getDashboardId) {
  const list = () => {
    const id = getDashboardId()
    if (!state.byDashboard[id]) state.byDashboard[id] = []
    return state.byDashboard[id]
  }

  const commit = () => scheduleSave(getDashboardId())

  const groups = computed(() => state.byDashboard[getDashboardId()] || [])

  const find = (groupId) => list().find((g) => g.id === groupId)

  const createGroup = (tileIds = [], name) => {
    const current = list()
    const group = {
      id: generateId(),
      name: uniqueName(current, name || `New group ${current.length + 1}`),
      collapsed: false,
      dateFilter: null,
      style: { ...DEFAULT_GROUP_STYLE },
      tileIds: [...tileIds],
    }
    // a tile belongs to one group at a time
    current.forEach((g) => {
      g.tileIds = g.tileIds.filter((id) => !tileIds.includes(id))
    })
    current.push(group)
    commit()
    return group
  }

  // `persist: false` repaints only, for a form previewing its changes before save
  const updateGroup = (groupId, patch, { persist = true } = {}) => {
    const group = find(groupId)
    if (!group) return
    Object.assign(group, patch)
    if (!persist) return
    // Bug B3: every collapse click used to save the whole board; collapse stays out of the save
    if (Object.keys(omit(patch, 'collapsed')).length) commit()
  }

  const removeGroup = (groupId) => {
    const current = list()
    const index = current.findIndex((g) => g.id === groupId)
    if (index >= 0) current.splice(index, 1)
    commit()
  }

  const addTiles = (groupId, tileIds) => {
    const group = find(groupId)
    if (!group) return
    list().forEach((g) => {
      if (g !== group) g.tileIds = g.tileIds.filter((id) => !tileIds.includes(id))
    })
    group.tileIds = [...new Set([...group.tileIds, ...tileIds])]
    commit()
  }

  /** Copies a group's settings right after it, holding `tileIds` (the caller copies the tiles). */
  const cloneGroup = (groupId, tileIds) => {
    const current = list()
    const source = find(groupId)
    if (!source) return
    const base = `Copy of ${source.name}`
    const copy = {
      ...JSON.parse(JSON.stringify(source)),
      id: generateId(),
      name: uniqueName(current, base),
      collapsed: false,
      tileIds: [...tileIds],
    }
    current.splice(current.indexOf(source) + 1, 0, copy)
    commit()
    return copy
  }

  // Dropping a header on another group puts it in that group's place.
  const moveGroup = (groupId, targetId) => {
    const current = list()
    const from = current.findIndex((g) => g.id === groupId)
    const to = current.findIndex((g) => g.id === targetId)
    if (from < 0 || to < 0 || from === to) return
    current.splice(to, 0, current.splice(from, 1)[0])
    commit()
  }

  const setAllCollapsed = (collapsed) => {
    list().forEach((g) => {
      g.collapsed = collapsed
    })
  }

  const groupOf = (tileId) => list().find((g) => g.tileIds.includes(tileId))

  return {
    groups,
    createGroup,
    updateGroup,
    removeGroup,
    addTiles,
    cloneGroup,
    moveGroup,
    setAllCollapsed,
    groupOf,
  }
}
