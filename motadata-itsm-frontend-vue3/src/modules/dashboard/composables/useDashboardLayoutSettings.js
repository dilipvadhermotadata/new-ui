import { reactive, watch } from 'vue'
import { usePreferenceComputed, usePreferenceMethods } from '@/state/preference/helpers'
import { transformLayoutSettings } from '@/data/dashboard'
import CONSTANTS from '@/constants'
import { useDashboardApi } from './useDashboardApi'

const MODULE_NAME = CONSTANTS.DASHBOARD

export const LAYOUT_DEFAULTS = Object.freeze({
  titleSize: 1,
  hGap: 14,
  vGap: 14,
  rowHeight: 110,
})

// slider index -> the widget title size the board renders
export const TITLE_FONT_SIZES = ['12px', '13px', '15px']

// Module-scoped so every board shares one copy: the grid view remounts on each save and
// component-local state would be rebuilt from the preference mid-edit.
const state = reactive({
  // the user's layout for every board (module preference)
  global: { ...LAYOUT_DEFAULTS },
  // per-board overrides (dashboard preference); null = loaded, no override
  byDashboard: {},
})

const loading = new Map()

let subscribed = false

export function useDashboardLayoutSettings() {
  const { layoutSettings } = usePreferenceComputed()
  const { updateModulePreference } = usePreferenceMethods()
  const { getDashboardPreferenceApi, updateDashboardPreferenceApi } = useDashboardApi()

  if (!subscribed) {
    subscribed = true
    watch(
      () => layoutSettings.value(MODULE_NAME),
      (raw) => {
        state.global = { ...LAYOUT_DEFAULTS, ...(transformLayoutSettings(raw) || {}) }
      },
      { immediate: true }
    )
  }

  // a board's layout is its override key by key, else the global value
  const settingsFor = (dashboardId) => ({
    ...state.global,
    ...(state.byDashboard[dashboardId] || {}),
  })

  const hasOverride = (dashboardId) => Boolean(state.byDashboard[dashboardId])

  // seeded from a preference the caller already fetched, so the board does not ask twice
  const setBoardOverride = (dashboardId, settings) => {
    if (!dashboardId) return
    state.byDashboard[dashboardId] = settings ? { ...settings } : null
  }

  const loadBoardOverride = (dashboardId) => {
    if (!dashboardId || dashboardId in state.byDashboard) return Promise.resolve()
    if (!loading.has(dashboardId)) {
      loading.set(
        dashboardId,
        getDashboardPreferenceApi(dashboardId)
          .then((preference) => setBoardOverride(dashboardId, preference.layoutSettings))
          .catch(() => {})
          .finally(() => loading.delete(dashboardId))
      )
    }
    return loading.get(dashboardId)
  }

  const applySettings = (values, { allDashboards, dashboardId }) => {
    if (allDashboards) {
      state.global = { ...LAYOUT_DEFAULTS, ...values }
      return updateModulePreference({ moduleName: MODULE_NAME, layoutSettings: { ...values } })
    }
    setBoardOverride(dashboardId, values)
    return updateDashboardPreferenceApi(dashboardId, { layoutSettings: { ...values } })
  }

  const clearOverride = (dashboardId) => {
    setBoardOverride(dashboardId, null)
    return updateDashboardPreferenceApi(dashboardId, { layoutSettings: null })
  }

  return {
    settingsFor,
    hasOverride,
    setBoardOverride,
    loadBoardOverride,
    applySettings,
    clearOverride,
  }
}
