import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref, nextTick } from 'vue'

const updateModulePreference = vi.fn().mockResolvedValue({})
const updateDashboardPreferenceApi = vi.fn().mockResolvedValue({})
const getDashboardPreferenceApi = vi.fn()
const stored = ref(null)

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({ layoutSettings: ref(() => stored.value) })),
  usePreferenceMethods: vi.fn(() => ({ updateModulePreference })),
}))

vi.mock('../useDashboardApi', () => ({
  useDashboardApi: () => ({ getDashboardPreferenceApi, updateDashboardPreferenceApi }),
}))

vi.mock('@/constants', () => ({ default: { DASHBOARD: 'dashboard' } }))

const { useDashboardLayoutSettings, LAYOUT_DEFAULTS } =
  await import('../useDashboardLayoutSettings')

describe('useDashboardLayoutSettings', () => {
  beforeEach(() => {
    updateModulePreference.mockClear()
    updateDashboardPreferenceApi.mockClear()
    getDashboardPreferenceApi.mockReset()
  })

  it('a board with no override follows the global layout', () => {
    const { settingsFor, hasOverride } = useDashboardLayoutSettings()

    expect(settingsFor(7)).toEqual(LAYOUT_DEFAULTS)
    expect(hasOverride(7)).toBe(false)
  })

  it('applying to all dashboards writes only the global values to the module preference', async () => {
    const { applySettings, settingsFor } = useDashboardLayoutSettings()

    await applySettings({ ...LAYOUT_DEFAULTS, rowHeight: 200 }, { allDashboards: true })

    expect(updateModulePreference).toHaveBeenCalledWith({
      moduleName: 'dashboard',
      layoutSettings: { ...LAYOUT_DEFAULTS, rowHeight: 200 },
    })
    expect(updateDashboardPreferenceApi).not.toHaveBeenCalled()
    expect(settingsFor(7).rowHeight).toBe(200)
  })

  it('a per-board override goes to that board preference and wins over the global layout', async () => {
    const { applySettings, settingsFor, hasOverride } = useDashboardLayoutSettings()

    await applySettings({ rowHeight: 60 }, { allDashboards: false, dashboardId: 7 })

    expect(updateDashboardPreferenceApi).toHaveBeenCalledWith(7, {
      layoutSettings: { rowHeight: 60 },
    })
    expect(settingsFor(7).rowHeight).toBe(60)
    expect(settingsFor(8).rowHeight).toBe(200)
    expect(hasOverride(7)).toBe(true)
    expect(hasOverride(8)).toBe(false)
  })

  it('clearing an override sends null and drops the board back to the global layout', async () => {
    const { clearOverride, settingsFor, hasOverride } = useDashboardLayoutSettings()

    await clearOverride(7)

    expect(updateDashboardPreferenceApi).toHaveBeenCalledWith(7, { layoutSettings: null })
    expect(hasOverride(7)).toBe(false)
    expect(settingsFor(7).rowHeight).toBe(200)
  })

  it('parses the string values the server stores for the global layout', async () => {
    stored.value = { hGap: '2', rowHeight: '90' }
    await nextTick()

    const { settingsFor } = useDashboardLayoutSettings()

    expect(settingsFor(7).hGap).toBe(2)
    expect(settingsFor(7).rowHeight).toBe(90)
    // an absent key still falls back to the shipped default rather than undefined
    expect(settingsFor(7).vGap).toBe(LAYOUT_DEFAULTS.vGap)
  })

  it('loads a board override once and merges it key by key', async () => {
    getDashboardPreferenceApi.mockResolvedValue({ layoutSettings: { hGap: 40 } })
    const { loadBoardOverride, settingsFor } = useDashboardLayoutSettings()

    await Promise.all([loadBoardOverride(9), loadBoardOverride(9)])
    await loadBoardOverride(9)

    expect(getDashboardPreferenceApi).toHaveBeenCalledTimes(1)
    expect(settingsFor(9).hGap).toBe(40)
    expect(settingsFor(9).rowHeight).toBe(90)
  })

  it('a board seeded from an already fetched preference is not fetched again', async () => {
    const { setBoardOverride, loadBoardOverride, hasOverride } = useDashboardLayoutSettings()

    setBoardOverride(11, null)
    await loadBoardOverride(11)

    expect(getDashboardPreferenceApi).not.toHaveBeenCalled()
    expect(hasOverride(11)).toBe(false)
  })
})
