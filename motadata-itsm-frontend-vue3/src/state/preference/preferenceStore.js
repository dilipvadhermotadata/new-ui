import { defineStore } from 'pinia'
import Merge from 'lodash/merge'
import MergeWith from 'lodash/mergeWith'
import { isLoggedIn } from '@utils/auth'
import {
  getPreferenceApi,
  updatePreferenceApi,
  updateAdminTourGuideApi,
  getTenantPreferenceApi,
  updateTenantPreferenceApi,
} from './api'

const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')

function getSavedState(key) {
  return (
    JSON.parse(window.localStorage.getItem(key)) || {
      appliedTheme: mediaQuery.matches ? 'black' : 'white',
      theme: 'auto',
      columns: [],
    }
  )
}

function saveState(key, state) {
  window.localStorage.setItem(key, JSON.stringify(state))
}

function normalizeAppliedTheme(value) {
  if (typeof value === 'string') {
    return value === 'black' ? 'black' : 'white'
  }
  if (value && typeof value === 'object' && typeof value.appliedTheme === 'string') {
    return value.appliedTheme === 'black' ? 'black' : 'white'
  }
  return mediaQuery.matches ? 'black' : 'white'
}

// Module-level so the in-flight request isn't serialized into the persisted state.
let inflightFetch = null

export const usePreferenceStore = defineStore('preference', {
  state: () => ({
    preference: {
      loading: false,
      modulePreferences: {},
      tenantPreferences: {},
      myAllowedModules: [],
      supportChat: false,
      pageSize: undefined,
      theme: undefined,
      attachmentPassword: '',
    },
    appliedTheme: normalizeAppliedTheme(getSavedState('applied.theme')),
    preferenceFetched: false,
  }),
  getters: {
    loading: (state) => state.preference.loading ?? false,
    preferences: (state) => state.preference ?? {},
    myAllowedModules: (state) => state.preference.myAllowedModules ?? [],
    defaultLayout: (state) => (moduleName) => {
      return state.preference.modulePreferences?.[moduleName]?.defaultLayout ?? 'list'
    },
    favouriteItems: (state) => (moduleName) => {
      return state.preference.modulePreferences?.[moduleName]?.favouriteItems ?? []
    },
    pageSize: (state) => (moduleName) => {
      if (!moduleName) {
        return state.preference.pageSize ?? 20
      }
      return (
        state.preference.modulePreferences?.[moduleName]?.pageSize ??
        state.preference.pageSize ??
        20
      )
    },
    defaultSearchId: (state) => (moduleName) => {
      return state.preference.modulePreferences?.[moduleName]?.defaultSearchId ?? null
    },
    defaultListingColumns: (state) => (moduleName) => {
      return state.preference.modulePreferences?.[moduleName]?.columns ?? []
    },
    defaultListingColumnsForSupportPortal: (state) => (moduleName) => {
      return state.preference.modulePreferences?.[moduleName]?.columnsForSupportPortal ?? []
    },
    pickerSelectionColumns: (state) => (moduleName) => {
      return state.preference.modulePreferences?.[moduleName]?.columnsForPickerSelection ?? []
    },
    defaultKanbanStatusColumns: (state) => (moduleName) => {
      return state.preference.modulePreferences?.[moduleName]?.kanbanStatusColumns ?? []
    },
    tenantPrefrences: (state) => state.preference.tenantPreferences ?? {},
    getSingleTenantPrefrence: (state) => (key) => {
      return state.preference.tenantPreferences?.[key]?.value ?? null
    },
    maxAllowedFileSize: (state) => state.preference.tenantPreferences?.maxFileSize?.value,
    thresholdLeaveBalance: (state) =>
      state.preference.tenantPreferences?.thresholdLeaveBalance?.value,
    shortcutEnabled: (state) => state.preference.shortcutEnabled ?? false,
    webNotificationPrefs: (state) => state.preference.webNotificationPrefs ?? {},
    showUiNotification: (state) => state.preference.showUiNotification ?? false,
    chatEnabled: (state) => state.preference.supportChat ?? false,
    rawTheme: (state) => state.preference.theme ?? 'auto',
    theme: (state) => state.preference.theme ?? 'auto',
    isSetupCompleted: (state) => state.preference.isSetupCompleted ?? false,
    isAdminTourGuideCompleted: (state) => state.preference.isAdminTourGuideCompleted ?? false,
    isDetailTourGuideCompleted: (state) => state.preference.isDetailTourGuideCompleted ?? false,
    dashboardPreferenceForUser: (state) => state.preference.dashboardPreferenceForUser ?? {},
    fileExtensionsNames: (state) =>
      state.preference.tenantPreferences?.fileExtensionNames?.value ?? '',
    fileExtensionMode: (state) =>
      state.preference.tenantPreferences?.fileExtensionAccessMode?.value ?? '',
    mimeTypeNames: (state) => state.preference.tenantPreferences?.mimeTypeNames?.value ?? '',
    mimeTypeAccessMode: (state) =>
      state.preference.tenantPreferences?.mimeTypeAccessMode?.value ?? '',
    attachmentPassword: (state) => state.preference.attachmentPassword ?? '',
    allowConversationSaveInDraft: (state) =>
      state.preference.tenantPreferences?.saveRepliesConversationInDraft?.value ?? false,
    allowUserToSelectFromEmail: (state) =>
      state.preference.tenantPreferences?.allowUserToSelectFromEmail?.value ?? false,
    allowUserToReopenClosedTasks: (state) =>
      state.preference.tenantPreferences?.allowUserToReopenClosedTasks?.value ?? false,
    allowUserToDeleteTasks: (state) =>
      state.preference.tenantPreferences?.allowUserToDeleteTasks?.value ?? false,
    enabledGdprCompliance: (state) =>
      state.preference.tenantPreferences?.gdprCompliance?.value ?? false,
    autoRefreshIntervalTime: (state) => (moduleName) => {
      return state.preference.modulePreferences?.[moduleName]?.autoRefreshIntervalTime ?? 0
    },
    // opaque per-module UI layout blob; the server stores it as a JSON string
    layoutSettings: (state) => (moduleName) => {
      return state.preference.modulePreferences?.[moduleName]?.layoutSettings ?? ''
    },
    // undefined until the user pins something, so callers can tell "never saved"
    // (apply defaults) from "unpinned everything" ([])
    pinnedFields: (state) => (moduleName) => {
      return state.preference.modulePreferences?.[moduleName]?.pinnedFields
    },
    // [{ view, order }] for the detail sidebar's customize-layout modal
    detailSections: (state) => (moduleName) => {
      return state.preference.modulePreferences?.[moduleName]?.sections ?? []
    },
    // relationship graph's Advanced Configuration; undefined when never saved
    graphViewSetting: (state) => (moduleName) => {
      return state.preference.modulePreferences?.[moduleName]?.graphViewSetting
    },
  },
  actions: {
    async init() {
      const listener = (e) => {
        if (this.preference.theme === 'auto') {
          this.setAppliedTheme(e.matches ? 'black' : 'white')
        }
      }
      mediaQuery.removeEventListener('change', listener)
      mediaQuery.addEventListener('change', listener)
      if (this.preference.theme === 'auto') {
        this.setAppliedTheme(mediaQuery.matches ? 'black' : 'white')
      }
      // Fetch preferences if user is logged in (like Vue 2)
      if (isLoggedIn()) {
        try {
          await Promise.all([this.trackedFetch(), this.fetchTenantPreference()])
        } catch (error) {}
      }
    },
    // A PATCH built from the not-yet-fetched store sends moduleUserPreferences: [] and wipes the user's columns.
    trackedFetch() {
      inflightFetch = inflightFetch || this.fetch().finally(() => (inflightFetch = null))
      return inflightFetch
    },
    async ensureFetched() {
      if (!this.preferenceFetched) await this.trackedFetch()
    },
    async fetch() {
      const data = await getPreferenceApi()
      this.preferenceFetched = true
      // Preserve already-fetched tenantPreferences so we don't lose them if fetch() runs later
      const preservedTenantPrefs = this.preference?.tenantPreferences || {}
      // destroy() flags loading:true on logout; the server payload never carries
      // `loading`, so clear it here or the layout spinner never ends after re-login.
      this.preference = Object.freeze({
        ...this.preference,
        ...data,
        loading: false,
        tenantPreferences: preservedTenantPrefs,
      })
      return data
    },
    async fetchTenantPreference(params) {
      const data = await getTenantPreferenceApi(params)
      this.preference = {
        ...this.preference,
        tenantPreferences: {
          ...this.preference.tenantPreferences,
          ...Object.freeze(data),
        },
      }
    },
    async updatePreference(payload, options) {
      if (!this.preferenceFetched) await this.ensureFetched()
      const mergedData = MergeWith({}, this.preference, payload, (objValue, srcValue) => {
        if (Array.isArray(objValue)) {
          return srcValue
        }
      })
      const data = await updatePreferenceApi(mergedData, options)
      this.preference = Object.freeze({
        ...this.preference,
        ...data,
        loading: false,
        tenantPreferences: {
          ...this.preference.tenantPreferences,
        },
      })
    },
    markAdminTourGuideSeen() {
      return this.markTourGuideSeen('isAdminTourGuideCompleted')
    },
    markDetailTourGuideSeen() {
      return this.markTourGuideSeen('isDetailTourGuideCompleted')
    },
    // Persist a one-time guided-tour flag silently (no success toast).
    // No-op if it's already set so a re-entry of the page won't re-patch.
    async markTourGuideSeen(flag) {
      if (!this.preferenceFetched) await this.ensureFetched()
      if (this.preference[flag]) return
      // Set optimistically so a concurrent call hits the guard and we PATCH only once.
      this.preference = Object.freeze({
        ...this.preference,
        [flag]: true,
      })
      const mergedData = MergeWith({}, this.preference, { [flag]: true }, (objValue, srcValue) => {
        if (Array.isArray(objValue)) {
          return srcValue
        }
      })
      const data = await updateAdminTourGuideApi(mergedData)
      this.preference = Object.freeze({
        ...this.preference,
        ...data,
        tenantPreferences: {
          ...this.preference.tenantPreferences,
        },
      })
    },
    async updateTenantPreference(payload) {
      const mergedData = Merge({}, this.preference.tenantPreferences, payload)
      const data = await updateTenantPreferenceApi(mergedData)
      this.preference = {
        ...this.preference,
        tenantPreferences: {
          ...this.preference.tenantPreferences,
          ...Object.freeze(data),
        },
      }
    },
    async updateModulePreference(payload, options) {
      if (!payload.moduleName) {
        throw new Error('Module name is required in update module preference')
      }
      // moduleName stays on the entry: it becomes `model` on the wire, and a
      // module the server never returned has no other source for it.
      await this.updatePreference({ modulePreferences: { [payload.moduleName]: payload } }, options)
    },
    setAppliedTheme(theme) {
      saveState('applied.theme', theme)
      this.appliedTheme = theme
    },
    destroy() {
      // Only clear modulePreferences like Vue 2, preserve theme and other settings
      this.preference = {
        ...this.preference,
        modulePreferences: {},
        loading: true,
      }
      this.preferenceFetched = false
    },
  },
})
