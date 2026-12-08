import { defineStore } from 'pinia'
import Constants from '@constants'
import { isLoggedIn, isPortalLogin } from '@utils/auth'
import { nestFields, flattenFields } from '@data/form'
import { customFieldsForAllAssetType } from '@modules/asset/helpers/asset-custom-fields'
import { getFormApi, getApprovalFormApi } from './api'
import { useModulesStore } from '@/state/modulesStore'
import { useLicenseStore } from '@/state/license/licenseStore'

// Guest and logged-in portal users share isPortalLogin but get different forms
// (/public vs /cportal), so the cache keys on login state too.
const _lastAudienceByModule = {}

export const useFormStore = defineStore('form', {
  state: () => ({
    forms: {}, // { [moduleName]: { loading, form } }
  }),
  getters: {
    getFormByModule: (state) => (moduleName) => {
      const entry = state.forms[moduleName] || { loading: true, form: { fields: [] } }
      return Object.assign({}, entry.form, {
        fields: nestFields(entry.form.fields),
      })
    },
    isLoading: (state) => (moduleName) => {
      const entry = state.forms[moduleName] || { loading: true }
      return entry.loading
    },
    getAttachmentFields: (state) => (moduleName) => {
      const entry = state.forms[moduleName] || { form: { fields: [] } }
      return (entry.form.fields || []).filter((field) => field.type === 'attachment')
    },
    getHiddenFields: (state) => (moduleName) => {
      const entry = state.forms[moduleName] || { form: { fields: [] } }
      return (entry.form.fields || []).filter((field) => field.markAsHidden).map((f) => f.paramName)
    },
    getPortalFields: (state) => (moduleName) => {
      const entry = state.forms[moduleName] || { form: { fields: [] } }
      return nestFields((entry.form.fields || []).filter((f) => f.useOnPortal))
    },
    getPortalEditableFields:
      (state) =>
      (moduleName, args = {}) => {
        // Inline implementation of getFields logic
        const entry = state.forms[moduleName] || { form: { fields: [] } }
        let fields = entry.form.fields || []

        if (fields.length <= 0) {
          return fields
        }

        // Apply exclude filters
        if (args.exclude && args.exclude.includes('system')) {
          fields = fields.filter((f) => f.isSystemField !== true)
        }
        if (args.exclude && args.exclude.length) {
          fields = fields.filter((f) => {
            if (f.inputType && args.exclude.includes(f.inputType)) {
              return false
            }
            if (f.type && args.exclude.includes(f.type)) {
              return false
            }
            return true
          })
        }

        // Apply only filters
        if (args.only && args.only.length) {
          fields = fields.filter(
            (f) => args.only.includes(f.type) || (f.inputType && args.only.includes(f.inputType))
          )
        }

        // Apply portal editable filter
        fields = fields.filter(
          (f) =>
            f.requesterCanEdit ||
            (f.useOnPortal && f.attributes?.systemManagedField) ||
            (f.type === 'label' && f.useOnPortal) ||
            (f.type === 'section' && f.useOnPortal) ||
            (f.type === 'api' && f.useOnPortal) ||
            (f.type === 'dynamic' && f.useOnPortal)
        )

        return fields
      },
    getFields: (state) => (moduleName, args) => {
      const {
        exclude = ['system'],
        only = [],
        excludeEmptySection = false,
        stages = [],
        filterFn = null,
      } = args || {}

      const entry = state.forms[moduleName] || { form: { fields: [] } }
      let fields = entry.form.fields || []
      if (fields.length <= 0) {
        return fields
      }
      if (exclude && exclude.includes('system')) {
        fields = fields.filter((f) => f.isSystemField !== true)
      }
      if (exclude && exclude.length) {
        fields = fields.filter((f) => {
          if (f.inputType && exclude.includes(f.inputType)) {
            return false
          }
          if (f.type && exclude.includes(f.type)) {
            return false
          }
          return true
        })
      }
      if (only && only.length) {
        fields = fields.filter(
          (f) => only.includes(f.type) || (f.inputType && only.includes(f.inputType))
        )
      }
      if (excludeEmptySection) {
        fields = fields.filter(
          (f, index, allFields) =>
            f.type !== 'section' ||
            allFields.filter((subField) => subField.sectionId === f.id).length
        )
      }
      if (stages && stages.length) {
        fields = fields.filter((f) => stages.includes(f.stage))
      }
      if (filterFn) {
        fields = filterFn(fields)
      }
      return nestFields(fields)
    },
    getAssetFields:
      (state) =>
      (moduleName, args = {}) => {
        // Inline getFields logic for asset fields
        const entry = state.forms[moduleName] || { form: { fields: [] } }
        let fields = entry.form.fields || []

        if (fields.length <= 0) {
          return fields
        }

        // Apply exclude filters
        if (args.exclude && args.exclude.includes('system')) {
          fields = fields.filter((f) => f.isSystemField !== true)
        }
        if (args.exclude && args.exclude.length) {
          fields = fields.filter((f) => {
            if (f.inputType && args.exclude.includes(f.inputType)) {
              return false
            }
            if (f.type && args.exclude.includes(f.type)) {
              return false
            }
            return true
          })
        }

        // Apply only filters
        if (args.only && args.only.length) {
          fields = fields.filter(
            (f) => args.only.includes(f.type) || (f.inputType && args.only.includes(f.inputType))
          )
        }

        // Apply filterFn if provided
        if (args.filterFn) {
          fields = args.filterFn(fields)
        }

        // Filter for asset fields
        fields = fields.filter((f) => f.attributes?.model === Constants.ASSET)
        return customFieldsForAllAssetType(fields, Constants.ASSET)
      },
    getCmdbFields:
      (state) =>
      (moduleName, args = {}) => {
        // Inline getFields logic for CMDB fields
        const entry = state.forms[moduleName] || { form: { fields: [] } }
        let fields = entry.form.fields || []

        if (fields.length <= 0) {
          return fields
        }

        // Apply exclude filters
        if (args.exclude && args.exclude.includes('system')) {
          fields = fields.filter((f) => f.isSystemField !== true)
        }
        if (args.exclude && args.exclude.length) {
          fields = fields.filter((f) => {
            if (f.inputType && args.exclude.includes(f.inputType)) {
              return false
            }
            if (f.type && args.exclude.includes(f.type)) {
              return false
            }
            return true
          })
        }

        // Apply only filters
        if (args.only && args.only.length) {
          fields = fields.filter(
            (f) => args.only.includes(f.type) || (f.inputType && args.only.includes(f.inputType))
          )
        }

        // Apply filterFn if provided
        if (args.filterFn) {
          fields = args.filterFn(fields)
        }

        // Filter for CMDB fields
        fields = fields.filter((f) => f.attributes?.model === Constants.CMDB)
        return customFieldsForAllAssetType(fields, Constants.CMDB)
      },
  },
  actions: {
    async init() {
      if (isLoggedIn()) {
        const licenseStore = useLicenseStore()
        const availableModules = licenseStore.availableModules || []
        const extraModules = [
          Constants.USER,
          Constants.FEEDBACK,
          Constants.MSP_COMPANY,
          Constants.TASK,
        ]
        if (availableModules.includes(Constants.ASSET)) {
          extraModules.push(Constants.SOFTWARE_LICENSE)
        }
        // If ASSET and CMDB are both available, add ASSET again (legacy logic)
        if (
          availableModules.includes(Constants.ASSET) &&
          availableModules.includes(Constants.CMDB)
        ) {
          extraModules.push(Constants.ASSET)
        }
        const modulesToFetch = [...availableModules, ...extraModules]
        await Promise.all(modulesToFetch.map((moduleName) => this.fetch(moduleName)))
      }
    },
    async fetch(moduleName, opts = {}) {
      // approvalRef ({ model, id }) loads the form as an approver of that record, so portal
      // approvers are not blocked by the module's support portal flag.
      const { force, approvalRef, ...params } = opts
      const currentPortal = isPortalLogin()
      const currentAudience = `${isLoggedIn()}:${currentPortal}`
      const lastAudience = _lastAudienceByModule[moduleName]
      const audienceChanged = lastAudience !== undefined && lastAudience !== currentAudience

      if (
        this.forms[moduleName] &&
        this.forms[moduleName].form.fields?.length > 0 &&
        !force &&
        !audienceChanged
      )
        return this.forms[moduleName].form
      const licenseStore = useLicenseStore()
      const availableModules = licenseStore.availableModules || []
      const extraModules = [
        Constants.USER,
        Constants.FEEDBACK,
        Constants.MSP_COMPANY,
        Constants.TASK,
      ]
      if (availableModules.includes(Constants.ASSET)) {
        extraModules.push(Constants.SOFTWARE_LICENSE)
        extraModules.push(Constants.ASSET_MOVEMENT)
      }
      if (availableModules.includes(Constants.ASSET) && availableModules.includes(Constants.CMDB)) {
        extraModules.push(Constants.ASSET)
      }

      // Check if module is in allowed list (same logic as Vue 2)
      if ([...availableModules, ...extraModules].includes(moduleName)) {
        // Skip fetch if data is already loaded (prevents resetting form rules state)
        const existing = this.forms[moduleName]
        if (
          !params &&
          !audienceChanged &&
          existing &&
          !existing.loading &&
          existing.form &&
          existing.form.fields &&
          existing.form.fields.length > 0
        ) {
          return existing.form
        }

        // Set loading state - preserve existing fields to avoid resetting form rules
        this.forms[moduleName] = {
          loading: true,
          form: existing?.form || { fields: [] },
        }

        try {
          const data =
            approvalRef && currentPortal
              ? await getApprovalFormApi(moduleName, approvalRef.model, approvalRef.id).catch(() =>
                  getFormApi(moduleName, currentPortal, params)
                )
              : await getFormApi(moduleName, currentPortal, params)
          this.forms[moduleName] = {
            loading: false,
            form: Object.freeze(data),
          }
          _lastAudienceByModule[moduleName] = currentAudience
          return data
        } catch (error) {
          // Set loading to false even on error
          this.forms[moduleName] = {
            loading: false,
            form: { fields: [] },
          }
          return null
        }
      }
      return null
    },
    destroy() {
      this.forms = {}
      Object.keys(_lastAudienceByModule).forEach((k) => delete _lastAudienceByModule[k])
    },

    // Convenience methods to match Vue 2 functionality
    requestFields(args = {}) {
      return this.getFields(Constants.REQUEST, args)
    },
    problemFields(args = {}) {
      return this.getFields(Constants.PROBLEM, args)
    },
    changeFields(args = {}) {
      return this.getFields(Constants.CHANGE, args)
    },
    releaseFields(args = {}) {
      return this.getFields(Constants.RELEASE, args)
    },
    assetFields(args = {}) {
      return this.getAssetFields(Constants.ASSET, args)
    },
    userFields(args = {}) {
      return this.getFields(Constants.USER, args)
    },
    feedbackFields(args = {}) {
      return this.getFields(Constants.FEEDBACK, args)
    },
    productFields(args = {}) {
      return this.getFields(Constants.PRODUCT, args)
    },
    vendorFields(args = {}) {
      return this.getFields(Constants.VENDOR, args)
    },
    contractFields(args = {}) {
      return this.getFields(Constants.CONTRACT, args)
    },
    purchaseFields(args = {}) {
      return this.getFields(Constants.PURCHASE, args)
    },
    projectFields(args = {}) {
      return this.getFields(Constants.PROJECT, args)
    },
    companyFields(args = {}) {
      return this.getFields(Constants.MSP_COMPANY, args)
    },
    taskFields(args = {}) {
      return this.getFields(Constants.TASK, args)
    },
    softwareLicenseFields(args = {}) {
      return this.getFields(Constants.SOFTWARE_LICENSE, args)
    },
  },
})
