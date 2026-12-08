import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@state/license/licenseStore', () => ({
  useLicenseStore: vi.fn(() => ({
    availableModules: ['request', 'problem', 'change', 'release'],
  })),
}))

vi.mock('@state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({})),
}))

vi.mock('@data/form', () => ({
  nestFields: vi.fn((fields) => fields),
  flattenFields: vi.fn((fields) => fields),
}))

vi.mock('@modules/asset/helpers/asset-custom-fields', () => ({
  customFieldsForAllAssetType: vi.fn((fields) => fields),
}))

vi.mock('../api.js', () => ({
  getFormApi: vi.fn().mockResolvedValue({ fields: [] }),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

import { nestFields } from '@data/form'

describe('form/helpers.js', () => {
  let useFormStore
  let useFormComputed
  let useFormMethods

  beforeEach(async () => {
    vi.clearAllMocks()
    nestFields.mockImplementation((fields) => fields)

    const pinia = createPinia()
    setActivePinia(pinia)

    const storeMod = await import('../formStore.js')
    useFormStore = storeMod.useFormStore

    const helpersMod = await import('../helpers.js')
    useFormComputed = helpersMod.useFormComputed
    useFormMethods = helpersMod.useFormMethods
  })

  describe('useFormComputed', () => {
    it('returns forms ref', () => {
      const computed = useFormComputed()
      expect(computed).toHaveProperty('forms')
    })

    it('generates computed properties for each standard module', () => {
      const computed = useFormComputed()

      // Check a selection of key modules
      expect(computed).toHaveProperty('requestForm')
      expect(computed).toHaveProperty('problemForm')
      expect(computed).toHaveProperty('changeForm')
      expect(computed).toHaveProperty('releaseForm')
      expect(computed).toHaveProperty('assetForm')
      expect(computed).toHaveProperty('userForm')
      expect(computed).toHaveProperty('feedbackForm')
      expect(computed).toHaveProperty('taskForm')
      expect(computed).toHaveProperty('cmdbForm')
      expect(computed).toHaveProperty('purchaseForm')
    })

    it('generates loading computed properties per module', () => {
      const computed = useFormComputed()

      expect(computed).toHaveProperty('requestLoading')
      expect(computed).toHaveProperty('problemLoading')
      expect(computed).toHaveProperty('changeLoading')
    })

    it('generates attachment fields computed properties per module', () => {
      const computed = useFormComputed()

      expect(computed).toHaveProperty('requestAttachmentFields')
      expect(computed).toHaveProperty('problemAttachmentFields')
    })

    it('generates hidden fields computed properties per module', () => {
      const computed = useFormComputed()

      expect(computed).toHaveProperty('requestHiddenFields')
      expect(computed).toHaveProperty('problemHiddenFields')
    })

    it('requestForm.value reflects store state', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: { id: 1, name: 'Request Form', fields: [] },
      }

      const computed = useFormComputed()
      const form = computed.requestForm.value
      expect(form.id).toBe(1)
      expect(form.name).toBe('Request Form')
    })

    it('requestLoading.value returns true when not loaded', () => {
      const computed = useFormComputed()
      expect(computed.requestLoading.value).toBe(true)
    })

    it('requestLoading.value returns false after loading', () => {
      const store = useFormStore()
      store.forms['request'] = { loading: false, form: { fields: [] } }

      const computed = useFormComputed()
      expect(computed.requestLoading.value).toBe(false)
    })

    it('requestAttachmentFields.value returns attachment fields', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: {
          fields: [
            { id: 'f1', type: 'attachment', paramName: 'files' },
            { id: 'f2', type: 'text', paramName: 'subject' },
          ],
        },
      }

      const computed = useFormComputed()
      const attachments = computed.requestAttachmentFields.value
      expect(attachments).toHaveLength(1)
      expect(attachments[0].type).toBe('attachment')
    })

    it('requestHiddenFields.value returns paramNames of hidden fields', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: {
          fields: [
            { id: 'f1', type: 'text', paramName: 'hiddenField', markAsHidden: true },
            { id: 'f2', type: 'text', paramName: 'visibleField', markAsHidden: false },
          ],
        },
      }

      const computed = useFormComputed()
      const hidden = computed.requestHiddenFields.value
      expect(hidden).toContain('hiddenField')
      expect(hidden).not.toContain('visibleField')
    })

    it('requestFields is a function that returns filtered fields', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: {
          fields: [
            { id: 'f1', type: 'text', paramName: 'subject', isSystemField: false },
            { id: 'f2', type: 'text', paramName: 'sysField', isSystemField: true },
          ],
        },
      }

      const computed = useFormComputed()
      expect(typeof computed.requestFields).toBe('function')
      const result = computed.requestFields({ exclude: ['system'] })
      expect(Array.isArray(result)).toBe(true)
    })

    it('provides getPortalFields utility method', () => {
      const computed = useFormComputed()
      expect(typeof computed.getPortalFields).toBe('function')
    })

    it('forms.value reflects store state', () => {
      const store = useFormStore()
      store.forms['change'] = { loading: false, form: { fields: [] } }

      const computed = useFormComputed()
      expect(computed.forms.value).toHaveProperty('change')
    })
  })

  describe('useFormMethods', () => {
    it('returns all expected method functions', () => {
      const methods = useFormMethods()

      expect(typeof methods.initForm).toBe('function')
      expect(typeof methods.destroyForm).toBe('function')
      expect(typeof methods.fetchForm).toBe('function')
      expect(typeof methods.getHiddenFields).toBe('function')
      expect(typeof methods.getFields).toBe('function')
      expect(typeof methods.getFormByModule).toBe('function')
      expect(typeof methods.getPortalFields).toBe('function')
      expect(typeof methods.getPortalEditableFields).toBe('function')
    })

    it('returns convenience fetch methods for all modules', () => {
      const methods = useFormMethods()

      expect(typeof methods.fetchRequestForm).toBe('function')
      expect(typeof methods.fetchProblemForm).toBe('function')
      expect(typeof methods.fetchChangeForm).toBe('function')
      expect(typeof methods.fetchReleaseForm).toBe('function')
      expect(typeof methods.fetchAssetForm).toBe('function')
      expect(typeof methods.fetchUserForm).toBe('function')
      expect(typeof methods.fetchFeedbackForm).toBe('function')
      expect(typeof methods.fetchProductForm).toBe('function')
      expect(typeof methods.fetchVendorForm).toBe('function')
      expect(typeof methods.fetchContractForm).toBe('function')
      expect(typeof methods.fetchPurchaseForm).toBe('function')
      expect(typeof methods.fetchProjectForm).toBe('function')
      expect(typeof methods.fetchCompanyForm).toBe('function')
      expect(typeof methods.fetchTaskForm).toBe('function')
      expect(typeof methods.fetchSoftwareLicenseForm).toBe('function')
    })

    it('destroyForm clears all forms in store', () => {
      const store = useFormStore()
      store.forms['request'] = { loading: false, form: { fields: [] } }
      store.forms['problem'] = { loading: false, form: { fields: [] } }

      const methods = useFormMethods()
      methods.destroyForm()

      expect(store.forms).toEqual({})
    })

    it('getFormByModule returns the form for a module', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: { id: 1, name: 'Request', fields: [] },
      }

      const methods = useFormMethods()
      const form = methods.getFormByModule('request')
      expect(form.id).toBe(1)
      expect(form.name).toBe('Request')
    })

    it('getHiddenFields returns paramNames of hidden fields', () => {
      const store = useFormStore()
      store.forms['problem'] = {
        loading: false,
        form: {
          fields: [
            { id: 'f1', type: 'text', paramName: 'internal', markAsHidden: true },
          ],
        },
      }

      const methods = useFormMethods()
      const hidden = methods.getHiddenFields('problem')
      expect(hidden).toContain('internal')
    })

    it('getFields filters fields correctly', () => {
      const store = useFormStore()
      store.forms['change'] = {
        loading: false,
        form: {
          fields: [
            { id: 'f1', type: 'text', paramName: 'subject', isSystemField: false },
            { id: 'f2', type: 'text', paramName: 'sysField', isSystemField: true },
          ],
        },
      }

      const methods = useFormMethods()
      const result = methods.getFields('change', { exclude: ['system'] })
      expect(result.some((f) => f.isSystemField === true)).toBe(false)
    })

    it('fetchRequestForm calls fetch with request module', async () => {
      const getFormApi = (await import('../api.js')).getFormApi
      getFormApi.mockResolvedValueOnce({ fields: [] })

      const methods = useFormMethods()
      await methods.fetchRequestForm({ filter: 'test' })

      expect(getFormApi).toHaveBeenCalledWith('request', false, { filter: 'test' })
    })

    it('fetchProblemForm calls fetch with problem module', async () => {
      const getFormApi = (await import('../api.js')).getFormApi
      getFormApi.mockResolvedValueOnce({ fields: [] })

      const methods = useFormMethods()
      await methods.fetchProblemForm()

      expect(getFormApi).toHaveBeenCalledWith('problem', false, {})
    })

    it('fetchTaskForm calls fetch with task module', async () => {
      const getFormApi = (await import('../api.js')).getFormApi
      getFormApi.mockResolvedValueOnce({ fields: [] })

      const methods = useFormMethods()
      await methods.fetchTaskForm()

      expect(getFormApi).toHaveBeenCalledWith('task', false, {})
    })

    it('getPortalFields returns portal fields for a module', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: {
          fields: [
            { id: 'f1', type: 'text', paramName: 'subject', useOnPortal: true },
            { id: 'f2', type: 'dropdown', paramName: 'priority', useOnPortal: false },
          ],
        },
      }

      const methods = useFormMethods()
      const portalFields = methods.getPortalFields('request')
      expect(portalFields).toHaveLength(1)
      expect(portalFields[0].paramName).toBe('subject')
    })
  })
})
