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

const mockGetFormApi = vi.fn().mockResolvedValue({ fields: [] })
const mockGetApprovalFormApi = vi.fn().mockResolvedValue({ fields: [] })
vi.mock('../api.js', () => ({
  getFormApi: (...args) => mockGetFormApi(...args),
  getApprovalFormApi: (...args) => mockGetApprovalFormApi(...args),
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: vi.fn(() => true),
  isPortalLogin: vi.fn(() => false),
}))

import { isLoggedIn, isPortalLogin } from '@utils/auth'
import { useLicenseStore } from '@state/license/licenseStore'
import { nestFields } from '@data/form'
import { customFieldsForAllAssetType } from '@modules/asset/helpers/asset-custom-fields'

describe('useFormStore', () => {
  let useFormStore

  beforeEach(async () => {
    vi.clearAllMocks()
    isLoggedIn.mockReturnValue(true)
    isPortalLogin.mockReturnValue(false)
    mockGetFormApi.mockResolvedValue({ fields: [] })
    useLicenseStore.mockReturnValue({
      availableModules: ['request', 'problem', 'change', 'release'],
    })
    nestFields.mockImplementation((fields) => fields)

    const pinia = createPinia()
    setActivePinia(pinia)
    const mod = await import('../formStore.js')
    useFormStore = mod.useFormStore
  })

  // ── Initial State ──

  describe('initial state', () => {
    it('has empty forms object', () => {
      const store = useFormStore()
      expect(store.forms).toEqual({})
    })
  })

  // ── Getters ──

  describe('getFormByModule', () => {
    it('returns default form with empty fields when module not loaded', () => {
      const store = useFormStore()
      const form = store.getFormByModule('request')
      expect(form).toMatchObject({ fields: [] })
    })

    it('returns form data after loading', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: { id: 1, name: 'Request Form', fields: [{ id: 'f1', type: 'text' }] },
      }
      const form = store.getFormByModule('request')
      expect(form.id).toBe(1)
      expect(form.name).toBe('Request Form')
    })

    it('calls nestFields on the form fields', () => {
      const store = useFormStore()
      const fields = [{ id: 'f1', type: 'text' }]
      store.forms['problem'] = {
        loading: false,
        form: { fields },
      }
      store.getFormByModule('problem')
      expect(nestFields).toHaveBeenCalledWith(fields)
    })
  })

  describe('isLoading', () => {
    it('returns true by default (when module not loaded)', () => {
      const store = useFormStore()
      expect(store.isLoading('request')).toBe(true)
    })

    it('returns false after successful fetch', () => {
      const store = useFormStore()
      store.forms['request'] = { loading: false, form: { fields: [] } }
      expect(store.isLoading('request')).toBe(false)
    })

    it('returns true while loading', () => {
      const store = useFormStore()
      store.forms['request'] = { loading: true, form: { fields: [] } }
      expect(store.isLoading('request')).toBe(true)
    })
  })

  describe('getAttachmentFields', () => {
    it('returns empty array when no form loaded', () => {
      const store = useFormStore()
      expect(store.getAttachmentFields('request')).toEqual([])
    })

    it('returns only attachment-type fields', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: {
          fields: [
            { id: 'f1', type: 'text', paramName: 'subject' },
            { id: 'f2', type: 'attachment', paramName: 'attachments' },
            { id: 'f3', type: 'attachment', paramName: 'screenshots' },
            { id: 'f4', type: 'dropdown', paramName: 'priority' },
          ],
        },
      }
      const attachments = store.getAttachmentFields('request')
      expect(attachments).toHaveLength(2)
      expect(attachments[0].type).toBe('attachment')
      expect(attachments[1].type).toBe('attachment')
    })

    it('returns empty array when no attachment fields exist', () => {
      const store = useFormStore()
      store.forms['problem'] = {
        loading: false,
        form: { fields: [{ id: 'f1', type: 'text', paramName: 'subject' }] },
      }
      expect(store.getAttachmentFields('problem')).toEqual([])
    })
  })

  describe('getHiddenFields', () => {
    it('returns empty array when no form loaded', () => {
      const store = useFormStore()
      expect(store.getHiddenFields('request')).toEqual([])
    })

    it('returns paramNames of hidden fields', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: {
          fields: [
            { id: 'f1', type: 'text', paramName: 'subject', markAsHidden: false },
            { id: 'f2', type: 'text', paramName: 'internalNote', markAsHidden: true },
            { id: 'f3', type: 'dropdown', paramName: 'category', markAsHidden: true },
            { id: 'f4', type: 'dropdown', paramName: 'priority', markAsHidden: false },
          ],
        },
      }
      const hiddenFields = store.getHiddenFields('request')
      expect(hiddenFields).toHaveLength(2)
      expect(hiddenFields).toContain('internalNote')
      expect(hiddenFields).toContain('category')
    })

    it('returns empty array when no fields are hidden', () => {
      const store = useFormStore()
      store.forms['problem'] = {
        loading: false,
        form: {
          fields: [{ id: 'f1', type: 'text', paramName: 'subject', markAsHidden: false }],
        },
      }
      expect(store.getHiddenFields('problem')).toEqual([])
    })
  })

  describe('getPortalFields', () => {
    it('returns empty array when no form loaded', () => {
      const store = useFormStore()
      expect(store.getPortalFields('request')).toEqual([])
    })

    it('returns only fields with useOnPortal=true', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: {
          fields: [
            { id: 'f1', type: 'text', paramName: 'subject', useOnPortal: true },
            { id: 'f2', type: 'dropdown', paramName: 'priority', useOnPortal: false },
            { id: 'f3', type: 'text', paramName: 'description', useOnPortal: true },
          ],
        },
      }
      const portalFields = store.getPortalFields('request')
      expect(portalFields).toHaveLength(2)
    })
  })

  describe('getFields', () => {
    it('returns empty array when no fields loaded', () => {
      const store = useFormStore()
      const result = store.getFields('request', {})
      expect(result).toEqual([])
    })

    it('excludes system fields by default', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: {
          fields: [
            { id: 'f1', type: 'text', paramName: 'subject', isSystemField: false },
            { id: 'f2', type: 'text', paramName: 'systemField', isSystemField: true },
            { id: 'f3', type: 'dropdown', paramName: 'priority', isSystemField: false },
          ],
        },
      }
      const result = store.getFields('request', { exclude: ['system'] })
      expect(result).toHaveLength(2)
      expect(result.some((f) => f.isSystemField === true)).toBe(false)
    })

    it('filters by inputType when specified in exclude', () => {
      const store = useFormStore()
      store.forms['problem'] = {
        loading: false,
        form: {
          fields: [
            { id: 'f1', type: 'text', inputType: 'text', paramName: 'subject' },
            { id: 'f2', type: 'text', inputType: 'richtext', paramName: 'description' },
          ],
        },
      }
      const result = store.getFields('problem', { exclude: ['richtext'] })
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('subject')
    })

    it('filters by type when specified in exclude', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: {
          fields: [
            { id: 'f1', type: 'section', paramName: 'sec1' },
            { id: 'f2', type: 'text', paramName: 'subject' },
            { id: 'f3', type: 'label', paramName: 'lbl1' },
          ],
        },
      }
      const result = store.getFields('request', { exclude: ['section', 'label'] })
      expect(result).toHaveLength(1)
      expect(result[0].type).toBe('text')
    })

    it('filters with "only" to include specific types', () => {
      const store = useFormStore()
      store.forms['change'] = {
        loading: false,
        form: {
          fields: [
            { id: 'f1', type: 'text', paramName: 'subject' },
            { id: 'f2', type: 'dropdown', paramName: 'priority' },
            { id: 'f3', type: 'text', paramName: 'description' },
          ],
        },
      }
      const result = store.getFields('change', { exclude: [], only: ['dropdown'] })
      expect(result).toHaveLength(1)
      expect(result[0].type).toBe('dropdown')
    })

    it('filters empty sections when excludeEmptySection=true', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: {
          fields: [
            { id: 'sec1', type: 'section', paramName: 'sec1' },
            { id: 'f1', type: 'text', paramName: 'subject', sectionId: 'sec1' },
            { id: 'sec2', type: 'section', paramName: 'sec2' }, // empty section
          ],
        },
      }
      const result = store.getFields('request', { exclude: [], excludeEmptySection: true })
      // sec1 has a child (f1), sec2 has none
      const sections = result.filter((f) => f.type === 'section')
      expect(sections).toHaveLength(1)
      expect(sections[0].id).toBe('sec1')
    })

    it('filters by stages when stages array provided', () => {
      const store = useFormStore()
      store.forms['change'] = {
        loading: false,
        form: {
          fields: [
            { id: 'f1', type: 'text', paramName: 'field1', stage: 'planning' },
            { id: 'f2', type: 'text', paramName: 'field2', stage: 'approval' },
            { id: 'f3', type: 'text', paramName: 'field3', stage: 'review' },
          ],
        },
      }
      const result = store.getFields('change', { exclude: [], stages: ['planning', 'review'] })
      expect(result).toHaveLength(2)
      expect(result.map((f) => f.stage)).toEqual(expect.arrayContaining(['planning', 'review']))
    })

    it('applies custom filterFn when provided', () => {
      const store = useFormStore()
      store.forms['problem'] = {
        loading: false,
        form: {
          fields: [
            { id: 'f1', type: 'text', paramName: 'subject', custom: true },
            { id: 'f2', type: 'dropdown', paramName: 'priority', custom: false },
          ],
        },
      }
      const result = store.getFields('problem', {
        exclude: [],
        filterFn: (fields) => fields.filter((f) => f.custom === true),
      })
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('subject')
    })

    it('calls nestFields on the result', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: {
          fields: [{ id: 'f1', type: 'text', paramName: 'subject', isSystemField: false }],
        },
      }
      store.getFields('request', { exclude: ['system'] })
      expect(nestFields).toHaveBeenCalled()
    })
  })

  // ── Actions ──

  describe('fetch', () => {
    it('calls getFormApi and stores result for available module', async () => {
      const mockForm = { id: 1, name: 'Request Form', fields: [{ id: 'f1', type: 'text' }] }
      mockGetFormApi.mockResolvedValueOnce(mockForm)

      const store = useFormStore()
      const result = await store.fetch('request')

      expect(mockGetFormApi).toHaveBeenCalledWith('request', false, {})
      expect(result).toEqual(mockForm)
      expect(store.forms['request'].loading).toBe(false)
      expect(store.forms['request'].form).toEqual(mockForm)
    })

    it('sets loading=true initially then false after success', async () => {
      let resolvePromise
      const pendingPromise = new Promise((resolve) => {
        resolvePromise = resolve
      })
      mockGetFormApi.mockReturnValueOnce(pendingPromise)

      const store = useFormStore()
      const fetchPromise = store.fetch('request')

      // While pending, loading should be true
      expect(store.forms['request']?.loading).toBe(true)

      resolvePromise({ fields: [] })
      await fetchPromise

      // After resolve, loading should be false
      expect(store.forms['request'].loading).toBe(false)
    })

    it('sets loading=false on API error', async () => {
      mockGetFormApi.mockRejectedValueOnce(new Error('Network Error'))

      const store = useFormStore()
      await store.fetch('request')

      expect(store.forms['request'].loading).toBe(false)
      expect(store.forms['request'].form).toEqual({ fields: [] })
    })

    it('returns null on API error', async () => {
      mockGetFormApi.mockRejectedValueOnce(new Error('Error'))

      const store = useFormStore()
      const result = await store.fetch('request')

      expect(result).toBeNull()
    })

    it('returns null for module not in available modules', async () => {
      useLicenseStore.mockReturnValue({
        availableModules: ['request'],
      })
      const store = useFormStore()
      const result = await store.fetch('nonexistent_module')
      expect(result).toBeNull()
      expect(mockGetFormApi).not.toHaveBeenCalled()
    })

    it('passes isPortalLogin to the API', async () => {
      isPortalLogin.mockReturnValue(true)
      mockGetFormApi.mockResolvedValueOnce({ fields: [] })

      const store = useFormStore()
      await store.fetch('request')

      expect(mockGetFormApi).toHaveBeenCalledWith('request', true, {})
    })

    it('refetches when a portal guest logs in (public form → cportal form)', async () => {
      isPortalLogin.mockReturnValue(true)
      isLoggedIn.mockReturnValue(false)
      mockGetFormApi.mockResolvedValue({ fields: [{ id: 1 }] })
      const store = useFormStore()
      store.destroy()

      await store.fetch('request')
      isLoggedIn.mockReturnValue(true)
      await store.fetch('request')

      expect(mockGetFormApi).toHaveBeenCalledTimes(2)
    })

    it('reuses the cached form while login state and portal are unchanged', async () => {
      isPortalLogin.mockReturnValue(true)
      mockGetFormApi.mockResolvedValue({ fields: [{ id: 1 }] })
      const store = useFormStore()
      store.destroy()

      await store.fetch('request')
      await store.fetch('request')

      expect(mockGetFormApi).toHaveBeenCalledTimes(1)
    })

    it('fetches user module (extra module)', async () => {
      useLicenseStore.mockReturnValue({ availableModules: [] })
      mockGetFormApi.mockResolvedValueOnce({ fields: [] })

      const store = useFormStore()
      await store.fetch('user')

      expect(mockGetFormApi).toHaveBeenCalledWith('user', false, {})
    })

    it('fetches task module (extra module)', async () => {
      useLicenseStore.mockReturnValue({ availableModules: [] })
      mockGetFormApi.mockResolvedValueOnce({ fields: [] })

      const store = useFormStore()
      await store.fetch('task')

      expect(mockGetFormApi).toHaveBeenCalledWith('task', false, {})
    })

    it('freezes form data when storing', async () => {
      const mockForm = { id: 1, fields: [] }
      mockGetFormApi.mockResolvedValueOnce(mockForm)

      const store = useFormStore()
      await store.fetch('request')

      expect(Object.isFrozen(store.forms['request'].form)).toBe(true)
    })

    it('skips API call and returns existing form when data already loaded and no params provided', async () => {
      const existingForm = { id: 99, fields: [{ id: 'f1', type: 'text' }] }
      const store = useFormStore()
      // Pre-populate with loaded data
      store.forms['request'] = {
        loading: false,
        form: existingForm,
      }

      const result = await store.fetch('request')

      expect(mockGetFormApi).not.toHaveBeenCalled()
      expect(result).toEqual(existingForm)
    })

    it('does NOT skip API call when force=true even if data exists', async () => {
      const existingForm = { id: 99, fields: [{ id: 'f1', type: 'text' }] }
      const newForm = { id: 100, fields: [{ id: 'f2', type: 'dropdown' }] }
      mockGetFormApi.mockResolvedValueOnce(newForm)

      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: existingForm,
      }

      const result = await store.fetch('request', { force: true })

      expect(mockGetFormApi).toHaveBeenCalledWith('request', false, {})
      expect(result).toEqual(newForm)
    })

    it('does NOT skip API call when existing data is still loading with empty fields', async () => {
      const newForm = { id: 100, fields: [{ id: 'f2', type: 'dropdown' }] }
      mockGetFormApi.mockResolvedValueOnce(newForm)

      const store = useFormStore()
      store.forms['request'] = {
        loading: true,
        form: { fields: [] },
      }

      const result = await store.fetch('request')

      // Early return at line 255 checks fields?.length > 0, empty fields means it proceeds
      expect(mockGetFormApi).toHaveBeenCalledWith('request', false, {})
      expect(result).toEqual(newForm)
    })

    it('does NOT skip API call when existing form has empty fields', async () => {
      const newForm = { id: 100, fields: [{ id: 'f2', type: 'dropdown' }] }
      mockGetFormApi.mockResolvedValueOnce(newForm)

      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: { fields: [] },
      }

      const result = await store.fetch('request')

      expect(mockGetFormApi).toHaveBeenCalledWith('request', false, {})
      expect(result).toEqual(newForm)
    })

    it('preserves existing form fields during loading state when force=true', async () => {
      let resolvePromise
      const pendingPromise = new Promise((resolve) => {
        resolvePromise = resolve
      })
      mockGetFormApi.mockReturnValueOnce(pendingPromise)

      const existingFields = [
        { id: 'f1', type: 'text' },
        { id: 'f2', type: 'dropdown' },
      ]
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: { fields: existingFields },
      }

      // Force a re-fetch with force=true to bypass early return
      const fetchPromise = store.fetch('request', { force: true })

      // While loading, existing form data should be preserved
      expect(store.forms['request'].loading).toBe(true)
      expect(store.forms['request'].form.fields).toEqual(existingFields)

      resolvePromise({ fields: [{ id: 'f3', type: 'new' }] })
      await fetchPromise

      expect(store.forms['request'].loading).toBe(false)
    })

    it('uses empty fields array when no existing form during loading', async () => {
      let resolvePromise
      const pendingPromise = new Promise((resolve) => {
        resolvePromise = resolve
      })
      mockGetFormApi.mockReturnValueOnce(pendingPromise)

      const store = useFormStore()
      // No existing entry
      const fetchPromise = store.fetch('request')

      // While loading, form should default to { fields: [] }
      expect(store.forms['request'].loading).toBe(true)
      expect(store.forms['request'].form).toEqual({ fields: [] })

      resolvePromise({ fields: [] })
      await fetchPromise
    })
  })

  describe('init', () => {
    it('fetches forms for all available modules when logged in', async () => {
      useLicenseStore.mockReturnValue({
        availableModules: ['request', 'problem'],
      })
      mockGetFormApi.mockResolvedValue({ fields: [] })

      const store = useFormStore()
      await store.init()

      const calledModules = mockGetFormApi.mock.calls.map((c) => c[0])
      expect(calledModules).toContain('request')
      expect(calledModules).toContain('problem')
      // Extra modules
      expect(calledModules).toContain('user')
      expect(calledModules).toContain('task')
    })

    it('does not fetch when not logged in', async () => {
      isLoggedIn.mockReturnValue(false)
      const store = useFormStore()
      await store.init()
      expect(mockGetFormApi).not.toHaveBeenCalled()
    })

    it('adds software_license when asset is available', async () => {
      useLicenseStore.mockReturnValue({
        availableModules: ['asset'],
      })
      mockGetFormApi.mockResolvedValue({ fields: [] })

      const store = useFormStore()
      await store.init()

      const calledModules = mockGetFormApi.mock.calls.map((c) => c[0])
      expect(calledModules).toContain('software_license')
    })

    it('pushes asset again to extraModules when both asset and cmdb are available', async () => {
      useLicenseStore.mockReturnValue({
        availableModules: ['asset', 'cmdb'],
      })
      mockGetFormApi.mockResolvedValue({ fields: [] })

      const store = useFormStore()
      await store.init()

      const calledModules = mockGetFormApi.mock.calls.map((c) => c[0])
      // 'asset' appears in availableModules AND as extra module (pushed twice)
      const assetCalls = calledModules.filter((m) => m === 'asset')
      expect(assetCalls.length).toBeGreaterThanOrEqual(2)
      // software_license should also be included since asset is available
      expect(calledModules).toContain('software_license')
      // cmdb should be in the list from availableModules
      expect(calledModules).toContain('cmdb')
    })

    it('does not push asset extra when only cmdb is available (no asset)', async () => {
      useLicenseStore.mockReturnValue({
        availableModules: ['cmdb'],
      })
      mockGetFormApi.mockResolvedValue({ fields: [] })

      const store = useFormStore()
      await store.init()

      const calledModules = mockGetFormApi.mock.calls.map((c) => c[0])
      // asset should NOT appear since it is not in availableModules
      expect(calledModules).not.toContain('asset')
      // software_license should NOT appear since asset is not available
      expect(calledModules).not.toContain('software_license')
      // cmdb from availableModules
      expect(calledModules).toContain('cmdb')
    })

    it('includes all extra modules (user, feedback, company, task)', async () => {
      useLicenseStore.mockReturnValue({
        availableModules: [],
      })
      mockGetFormApi.mockResolvedValue({ fields: [] })

      const store = useFormStore()
      await store.init()

      const calledModules = mockGetFormApi.mock.calls.map((c) => c[0])
      expect(calledModules).toContain('user')
      expect(calledModules).toContain('feedback')
      expect(calledModules).toContain('company')
      expect(calledModules).toContain('task')
    })
  })

  describe('destroy', () => {
    it('clears all forms', async () => {
      const store = useFormStore()
      store.forms['request'] = { loading: false, form: { fields: [] } }
      store.forms['problem'] = { loading: false, form: { fields: [] } }

      store.destroy()

      expect(store.forms).toEqual({})
    })
  })

  // ── Convenience methods ──

  describe('convenience field methods', () => {
    it('requestFields calls getFields with request module', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: { fields: [{ id: 'f1', type: 'text', isSystemField: false }] },
      }
      const result = store.requestFields({ exclude: ['system'] })
      // Should return fields for request
      expect(Array.isArray(result)).toBe(true)
    })

    it('problemFields returns problem form fields', () => {
      const store = useFormStore()
      store.forms['problem'] = {
        loading: false,
        form: { fields: [{ id: 'f1', type: 'dropdown', isSystemField: false }] },
      }
      const result = store.problemFields({ exclude: [] })
      expect(Array.isArray(result)).toBe(true)
    })

    it('changeFields delegates to getFields with change module', () => {
      const store = useFormStore()
      store.forms['change'] = {
        loading: false,
        form: { fields: [{ id: 'f1', type: 'text', paramName: 'summary' }] },
      }
      const result = store.changeFields({ exclude: [] })
      expect(Array.isArray(result)).toBe(true)
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('summary')
    })

    it('releaseFields delegates to getFields with release module', () => {
      const store = useFormStore()
      store.forms['release'] = {
        loading: false,
        form: { fields: [{ id: 'f1', type: 'text', paramName: 'title' }] },
      }
      const result = store.releaseFields({ exclude: [] })
      expect(Array.isArray(result)).toBe(true)
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('title')
    })

    it('assetFields delegates to getAssetFields with asset module', () => {
      const store = useFormStore()
      store.forms['asset'] = {
        loading: false,
        form: {
          fields: [
            { id: 'f1', type: 'text', paramName: 'name', attributes: { model: 'asset' } },
            { id: 'f2', type: 'text', paramName: 'other', attributes: { model: 'cmdb' } },
          ],
        },
      }
      const result = store.assetFields({ exclude: [] })
      expect(Array.isArray(result)).toBe(true)
      // Only the field with model === 'asset' should remain
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('name')
      expect(customFieldsForAllAssetType).toHaveBeenCalledWith(
        expect.arrayContaining([expect.objectContaining({ paramName: 'name' })]),
        'asset'
      )
    })

    it('userFields delegates to getFields with user module', () => {
      const store = useFormStore()
      store.forms['user'] = {
        loading: false,
        form: { fields: [{ id: 'f1', type: 'text', paramName: 'fullName' }] },
      }
      const result = store.userFields({ exclude: [] })
      expect(Array.isArray(result)).toBe(true)
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('fullName')
    })

    it('feedbackFields delegates to getFields with feedback module', () => {
      const store = useFormStore()
      store.forms['feedback'] = {
        loading: false,
        form: { fields: [{ id: 'f1', type: 'text', paramName: 'comment' }] },
      }
      const result = store.feedbackFields({ exclude: [] })
      expect(Array.isArray(result)).toBe(true)
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('comment')
    })

    it('taskFields delegates to getFields with task module', () => {
      const store = useFormStore()
      store.forms['task'] = {
        loading: false,
        form: { fields: [{ id: 'f1', type: 'text', paramName: 'taskName' }] },
      }
      const result = store.taskFields({ exclude: [] })
      expect(Array.isArray(result)).toBe(true)
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('taskName')
    })

    it('softwareLicenseFields delegates to getFields with software_license module', () => {
      const store = useFormStore()
      store.forms['software_license'] = {
        loading: false,
        form: { fields: [{ id: 'f1', type: 'text', paramName: 'licenseKey' }] },
      }
      const result = store.softwareLicenseFields({ exclude: [] })
      expect(Array.isArray(result)).toBe(true)
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('licenseKey')
    })

    it('companyFields delegates to getFields with company module', () => {
      const store = useFormStore()
      store.forms['company'] = {
        loading: false,
        form: { fields: [{ id: 'f1', type: 'text', paramName: 'companyName' }] },
      }
      const result = store.companyFields({ exclude: [] })
      expect(Array.isArray(result)).toBe(true)
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('companyName')
    })

    it('productFields delegates to getFields with product module', () => {
      const store = useFormStore()
      store.forms['product'] = {
        loading: false,
        form: { fields: [{ id: 'f1', type: 'text', paramName: 'productName' }] },
      }
      const result = store.productFields({ exclude: [] })
      expect(Array.isArray(result)).toBe(true)
      expect(result).toHaveLength(1)
    })

    it('vendorFields delegates to getFields with vendor module', () => {
      const store = useFormStore()
      store.forms['vendor'] = {
        loading: false,
        form: { fields: [{ id: 'f1', type: 'text', paramName: 'vendorName' }] },
      }
      const result = store.vendorFields({ exclude: [] })
      expect(Array.isArray(result)).toBe(true)
      expect(result).toHaveLength(1)
    })

    it('contractFields delegates to getFields with contract module', () => {
      const store = useFormStore()
      store.forms['contract'] = {
        loading: false,
        form: { fields: [{ id: 'f1', type: 'text', paramName: 'contractNo' }] },
      }
      const result = store.contractFields({ exclude: [] })
      expect(Array.isArray(result)).toBe(true)
      expect(result).toHaveLength(1)
    })

    it('purchaseFields delegates to getFields with purchase module', () => {
      const store = useFormStore()
      store.forms['purchase'] = {
        loading: false,
        form: { fields: [{ id: 'f1', type: 'text', paramName: 'poNumber' }] },
      }
      const result = store.purchaseFields({ exclude: [] })
      expect(Array.isArray(result)).toBe(true)
      expect(result).toHaveLength(1)
    })

    it('projectFields delegates to getFields with project module', () => {
      const store = useFormStore()
      store.forms['project'] = {
        loading: false,
        form: { fields: [{ id: 'f1', type: 'text', paramName: 'projectTitle' }] },
      }
      const result = store.projectFields({ exclude: [] })
      expect(Array.isArray(result)).toBe(true)
      expect(result).toHaveLength(1)
    })
  })

  // ── getPortalEditableFields getter ──

  describe('getPortalEditableFields', () => {
    it('returns empty array when no form loaded', () => {
      const store = useFormStore()
      const result = store.getPortalEditableFields('request')
      expect(result).toEqual([])
    })

    it('returns empty array when fields array is empty', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: { fields: [] },
      }
      const result = store.getPortalEditableFields('request')
      expect(result).toEqual([])
    })

    it('includes fields with requesterCanEdit=true', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: {
          fields: [
            { id: 'f1', type: 'text', paramName: 'subject', requesterCanEdit: true },
            { id: 'f2', type: 'text', paramName: 'internal', requesterCanEdit: false },
          ],
        },
      }
      const result = store.getPortalEditableFields('request')
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('subject')
    })

    it('includes fields with useOnPortal and systemManagedField attribute', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: {
          fields: [
            {
              id: 'f1',
              type: 'text',
              paramName: 'managed',
              requesterCanEdit: false,
              useOnPortal: true,
              attributes: { systemManagedField: true },
            },
            {
              id: 'f2',
              type: 'text',
              paramName: 'notManaged',
              requesterCanEdit: false,
              useOnPortal: true,
              attributes: { systemManagedField: false },
            },
            {
              id: 'f3',
              type: 'text',
              paramName: 'noPortal',
              requesterCanEdit: false,
              useOnPortal: false,
              attributes: { systemManagedField: true },
            },
          ],
        },
      }
      const result = store.getPortalEditableFields('request')
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('managed')
    })

    it('includes label fields with useOnPortal=true', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: {
          fields: [
            {
              id: 'f1',
              type: 'label',
              paramName: 'lbl1',
              useOnPortal: true,
              requesterCanEdit: false,
            },
            {
              id: 'f2',
              type: 'label',
              paramName: 'lbl2',
              useOnPortal: false,
              requesterCanEdit: false,
            },
          ],
        },
      }
      const result = store.getPortalEditableFields('request')
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('lbl1')
    })

    it('includes section fields with useOnPortal=true', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: {
          fields: [
            {
              id: 'f1',
              type: 'section',
              paramName: 'sec1',
              useOnPortal: true,
              requesterCanEdit: false,
            },
            {
              id: 'f2',
              type: 'section',
              paramName: 'sec2',
              useOnPortal: false,
              requesterCanEdit: false,
            },
          ],
        },
      }
      const result = store.getPortalEditableFields('request')
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('sec1')
    })

    it('includes api fields with useOnPortal=true', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: {
          fields: [
            {
              id: 'f1',
              type: 'api',
              paramName: 'apiField',
              useOnPortal: true,
              requesterCanEdit: false,
            },
            {
              id: 'f2',
              type: 'api',
              paramName: 'apiNoPortal',
              useOnPortal: false,
              requesterCanEdit: false,
            },
          ],
        },
      }
      const result = store.getPortalEditableFields('request')
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('apiField')
    })

    it('includes dynamic fields with useOnPortal=true', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: {
          fields: [
            {
              id: 'f1',
              type: 'dynamic',
              paramName: 'dynField',
              useOnPortal: true,
              requesterCanEdit: false,
            },
            {
              id: 'f2',
              type: 'dynamic',
              paramName: 'dynNoPortal',
              useOnPortal: false,
              requesterCanEdit: false,
            },
          ],
        },
      }
      const result = store.getPortalEditableFields('request')
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('dynField')
    })

    it('excludes fields with non-portal types that lack requesterCanEdit', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: {
          fields: [
            {
              id: 'f1',
              type: 'text',
              paramName: 'regular',
              requesterCanEdit: false,
              useOnPortal: true,
            },
            {
              id: 'f2',
              type: 'dropdown',
              paramName: 'drop',
              requesterCanEdit: false,
              useOnPortal: false,
            },
          ],
        },
      }
      const result = store.getPortalEditableFields('request')
      // 'text' with useOnPortal but no requesterCanEdit and no systemManagedField -> excluded
      // 'dropdown' with no useOnPortal and no requesterCanEdit -> excluded
      expect(result).toHaveLength(0)
    })

    it('applies exclude filter to remove system fields', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: {
          fields: [
            {
              id: 'f1',
              type: 'text',
              paramName: 'editable',
              requesterCanEdit: true,
              isSystemField: true,
            },
            {
              id: 'f2',
              type: 'text',
              paramName: 'custom',
              requesterCanEdit: true,
              isSystemField: false,
            },
          ],
        },
      }
      const result = store.getPortalEditableFields('request', { exclude: ['system'] })
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('custom')
    })

    it('applies exclude filter to remove fields by type', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: {
          fields: [
            {
              id: 'f1',
              type: 'label',
              paramName: 'lbl1',
              useOnPortal: true,
              requesterCanEdit: false,
            },
            {
              id: 'f2',
              type: 'section',
              paramName: 'sec1',
              useOnPortal: true,
              requesterCanEdit: false,
            },
            { id: 'f3', type: 'text', paramName: 'txt1', requesterCanEdit: true },
          ],
        },
      }
      const result = store.getPortalEditableFields('request', { exclude: ['label'] })
      // label excluded by type, section and text remain
      expect(result).toHaveLength(2)
      expect(result.find((f) => f.type === 'label')).toBeUndefined()
    })

    it('applies exclude filter to remove fields by inputType', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: {
          fields: [
            {
              id: 'f1',
              type: 'text',
              inputType: 'richtext',
              paramName: 'desc',
              requesterCanEdit: true,
            },
            {
              id: 'f2',
              type: 'text',
              inputType: 'plaintext',
              paramName: 'subject',
              requesterCanEdit: true,
            },
          ],
        },
      }
      const result = store.getPortalEditableFields('request', { exclude: ['richtext'] })
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('subject')
    })

    it('applies only filter to include specific types', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: {
          fields: [
            { id: 'f1', type: 'text', paramName: 'txt', requesterCanEdit: true },
            { id: 'f2', type: 'dropdown', paramName: 'drop', requesterCanEdit: true },
            {
              id: 'f3',
              type: 'label',
              paramName: 'lbl',
              useOnPortal: true,
              requesterCanEdit: false,
            },
          ],
        },
      }
      const result = store.getPortalEditableFields('request', { only: ['dropdown'] })
      // Only dropdown fields pass the 'only' filter, then portal editable filter applies
      expect(result).toHaveLength(1)
      expect(result[0].type).toBe('dropdown')
    })

    it('applies only filter by inputType', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: {
          fields: [
            {
              id: 'f1',
              type: 'text',
              inputType: 'richtext',
              paramName: 'desc',
              requesterCanEdit: true,
            },
            {
              id: 'f2',
              type: 'text',
              inputType: 'plaintext',
              paramName: 'subject',
              requesterCanEdit: true,
            },
          ],
        },
      }
      const result = store.getPortalEditableFields('request', { only: ['richtext'] })
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('desc')
    })

    it('combines multiple portal editable criteria', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: {
          fields: [
            { id: 'f1', type: 'text', paramName: 'editable', requesterCanEdit: true },
            {
              id: 'f2',
              type: 'label',
              paramName: 'lbl',
              useOnPortal: true,
              requesterCanEdit: false,
            },
            {
              id: 'f3',
              type: 'section',
              paramName: 'sec',
              useOnPortal: true,
              requesterCanEdit: false,
            },
            { id: 'f4', type: 'api', paramName: 'api', useOnPortal: true, requesterCanEdit: false },
            {
              id: 'f5',
              type: 'dynamic',
              paramName: 'dyn',
              useOnPortal: true,
              requesterCanEdit: false,
            },
            {
              id: 'f6',
              type: 'text',
              paramName: 'sysMgd',
              useOnPortal: true,
              requesterCanEdit: false,
              attributes: { systemManagedField: true },
            },
            { id: 'f7', type: 'text', paramName: 'excluded', requesterCanEdit: false },
          ],
        },
      }
      const result = store.getPortalEditableFields('request')
      expect(result).toHaveLength(6)
      expect(result.find((f) => f.paramName === 'excluded')).toBeUndefined()
    })
  })

  // ── getAssetFields getter ──

  describe('getAssetFields', () => {
    it('returns empty array when no form loaded', () => {
      const store = useFormStore()
      const result = store.getAssetFields('asset')
      expect(result).toEqual([])
    })

    it('returns empty array when fields array is empty', () => {
      const store = useFormStore()
      store.forms['asset'] = {
        loading: false,
        form: { fields: [] },
      }
      const result = store.getAssetFields('asset')
      expect(result).toEqual([])
    })

    it('filters fields by attributes.model === asset', () => {
      const store = useFormStore()
      store.forms['asset'] = {
        loading: false,
        form: {
          fields: [
            { id: 'f1', type: 'text', paramName: 'name', attributes: { model: 'asset' } },
            { id: 'f2', type: 'text', paramName: 'ciName', attributes: { model: 'cmdb' } },
            { id: 'f3', type: 'text', paramName: 'serial', attributes: { model: 'asset' } },
            { id: 'f4', type: 'text', paramName: 'noModel' },
          ],
        },
      }
      const result = store.getAssetFields('asset')
      expect(result).toHaveLength(2)
      expect(result[0].paramName).toBe('name')
      expect(result[1].paramName).toBe('serial')
    })

    it('calls customFieldsForAllAssetType with filtered fields and asset constant', () => {
      customFieldsForAllAssetType.mockClear()
      const store = useFormStore()
      store.forms['asset'] = {
        loading: false,
        form: {
          fields: [{ id: 'f1', type: 'text', paramName: 'name', attributes: { model: 'asset' } }],
        },
      }
      store.getAssetFields('asset')
      expect(customFieldsForAllAssetType).toHaveBeenCalledWith(
        [expect.objectContaining({ paramName: 'name' })],
        'asset'
      )
    })

    it('applies exclude system filter before model filter', () => {
      const store = useFormStore()
      store.forms['asset'] = {
        loading: false,
        form: {
          fields: [
            {
              id: 'f1',
              type: 'text',
              paramName: 'sys',
              isSystemField: true,
              attributes: { model: 'asset' },
            },
            {
              id: 'f2',
              type: 'text',
              paramName: 'custom',
              isSystemField: false,
              attributes: { model: 'asset' },
            },
          ],
        },
      }
      const result = store.getAssetFields('asset', { exclude: ['system'] })
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('custom')
    })

    it('applies exclude by type before model filter', () => {
      const store = useFormStore()
      store.forms['asset'] = {
        loading: false,
        form: {
          fields: [
            { id: 'f1', type: 'section', paramName: 'sec', attributes: { model: 'asset' } },
            { id: 'f2', type: 'text', paramName: 'txt', attributes: { model: 'asset' } },
          ],
        },
      }
      const result = store.getAssetFields('asset', { exclude: ['section'] })
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('txt')
    })

    it('applies only filter before model filter', () => {
      const store = useFormStore()
      store.forms['asset'] = {
        loading: false,
        form: {
          fields: [
            { id: 'f1', type: 'text', paramName: 'txt', attributes: { model: 'asset' } },
            { id: 'f2', type: 'dropdown', paramName: 'drop', attributes: { model: 'asset' } },
          ],
        },
      }
      const result = store.getAssetFields('asset', { only: ['dropdown'] })
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('drop')
    })

    it('applies filterFn before model filter', () => {
      const store = useFormStore()
      store.forms['asset'] = {
        loading: false,
        form: {
          fields: [
            {
              id: 'f1',
              type: 'text',
              paramName: 'keep',
              custom: true,
              attributes: { model: 'asset' },
            },
            {
              id: 'f2',
              type: 'text',
              paramName: 'remove',
              custom: false,
              attributes: { model: 'asset' },
            },
          ],
        },
      }
      const result = store.getAssetFields('asset', {
        filterFn: (fields) => fields.filter((f) => f.custom === true),
      })
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('keep')
    })
  })

  // ── getCmdbFields getter ──

  describe('getCmdbFields', () => {
    it('returns empty array when no form loaded', () => {
      const store = useFormStore()
      const result = store.getCmdbFields('cmdb')
      expect(result).toEqual([])
    })

    it('returns empty array when fields array is empty', () => {
      const store = useFormStore()
      store.forms['cmdb'] = {
        loading: false,
        form: { fields: [] },
      }
      const result = store.getCmdbFields('cmdb')
      expect(result).toEqual([])
    })

    it('filters fields by attributes.model === cmdb', () => {
      const store = useFormStore()
      store.forms['cmdb'] = {
        loading: false,
        form: {
          fields: [
            { id: 'f1', type: 'text', paramName: 'ciName', attributes: { model: 'cmdb' } },
            { id: 'f2', type: 'text', paramName: 'assetName', attributes: { model: 'asset' } },
            { id: 'f3', type: 'text', paramName: 'ciSerial', attributes: { model: 'cmdb' } },
            { id: 'f4', type: 'text', paramName: 'noModel' },
          ],
        },
      }
      const result = store.getCmdbFields('cmdb')
      expect(result).toHaveLength(2)
      expect(result[0].paramName).toBe('ciName')
      expect(result[1].paramName).toBe('ciSerial')
    })

    it('calls customFieldsForAllAssetType with filtered fields and cmdb constant', () => {
      customFieldsForAllAssetType.mockClear()
      const store = useFormStore()
      store.forms['cmdb'] = {
        loading: false,
        form: {
          fields: [{ id: 'f1', type: 'text', paramName: 'ciName', attributes: { model: 'cmdb' } }],
        },
      }
      store.getCmdbFields('cmdb')
      expect(customFieldsForAllAssetType).toHaveBeenCalledWith(
        [expect.objectContaining({ paramName: 'ciName' })],
        'cmdb'
      )
    })

    it('applies exclude system filter before model filter', () => {
      const store = useFormStore()
      store.forms['cmdb'] = {
        loading: false,
        form: {
          fields: [
            {
              id: 'f1',
              type: 'text',
              paramName: 'sys',
              isSystemField: true,
              attributes: { model: 'cmdb' },
            },
            {
              id: 'f2',
              type: 'text',
              paramName: 'custom',
              isSystemField: false,
              attributes: { model: 'cmdb' },
            },
          ],
        },
      }
      const result = store.getCmdbFields('cmdb', { exclude: ['system'] })
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('custom')
    })

    it('applies exclude by type before model filter', () => {
      const store = useFormStore()
      store.forms['cmdb'] = {
        loading: false,
        form: {
          fields: [
            { id: 'f1', type: 'section', paramName: 'sec', attributes: { model: 'cmdb' } },
            { id: 'f2', type: 'text', paramName: 'txt', attributes: { model: 'cmdb' } },
          ],
        },
      }
      const result = store.getCmdbFields('cmdb', { exclude: ['section'] })
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('txt')
    })

    it('applies only filter before model filter', () => {
      const store = useFormStore()
      store.forms['cmdb'] = {
        loading: false,
        form: {
          fields: [
            { id: 'f1', type: 'text', paramName: 'txt', attributes: { model: 'cmdb' } },
            { id: 'f2', type: 'dropdown', paramName: 'drop', attributes: { model: 'cmdb' } },
          ],
        },
      }
      const result = store.getCmdbFields('cmdb', { only: ['dropdown'] })
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('drop')
    })

    it('applies filterFn before model filter', () => {
      const store = useFormStore()
      store.forms['cmdb'] = {
        loading: false,
        form: {
          fields: [
            {
              id: 'f1',
              type: 'text',
              paramName: 'keep',
              custom: true,
              attributes: { model: 'cmdb' },
            },
            {
              id: 'f2',
              type: 'text',
              paramName: 'remove',
              custom: false,
              attributes: { model: 'cmdb' },
            },
          ],
        },
      }
      const result = store.getCmdbFields('cmdb', {
        filterFn: (fields) => fields.filter((f) => f.custom === true),
      })
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('keep')
    })
  })

  // ── Coverage: null/undefined fields edge cases ──

  describe('getters with null/undefined fields', () => {
    it('getAttachmentFields handles form with null fields', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: { fields: null },
      }
      const result = store.getAttachmentFields('request')
      expect(result).toEqual([])
    })

    it('getHiddenFields handles form with null fields', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: { fields: null },
      }
      const result = store.getHiddenFields('request')
      expect(result).toEqual([])
    })

    it('getPortalFields handles form with null fields', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: { fields: null },
      }
      const result = store.getPortalFields('request')
      expect(result).toEqual([])
    })

    it('getPortalEditableFields handles form with null fields', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: { fields: null },
      }
      const result = store.getPortalEditableFields('request')
      expect(result).toEqual([])
    })

    it('getFields handles null args parameter', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: {
          fields: [{ id: 'f1', type: 'text', paramName: 'subject', isSystemField: false }],
        },
      }
      const result = store.getFields('request', null)
      // With null args, defaults are used (exclude: ['system'])
      expect(Array.isArray(result)).toBe(true)
    })

    it('getFields handles undefined args parameter', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: {
          fields: [{ id: 'f1', type: 'text', paramName: 'subject', isSystemField: false }],
        },
      }
      const result = store.getFields('request')
      expect(Array.isArray(result)).toBe(true)
    })
  })

  // ── Coverage: getAssetFields / getCmdbFields inputType exclude ──

  describe('getAssetFields inputType exclude', () => {
    it('excludes fields by inputType', () => {
      const store = useFormStore()
      store.forms['asset'] = {
        loading: false,
        form: {
          fields: [
            {
              id: 'f1',
              type: 'text',
              inputType: 'richtext',
              paramName: 'desc',
              attributes: { model: 'asset' },
            },
            {
              id: 'f2',
              type: 'text',
              inputType: 'plaintext',
              paramName: 'name',
              attributes: { model: 'asset' },
            },
          ],
        },
      }
      const result = store.getAssetFields('asset', { exclude: ['richtext'] })
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('name')
    })
  })

  describe('getCmdbFields inputType exclude', () => {
    it('excludes fields by inputType', () => {
      const store = useFormStore()
      store.forms['cmdb'] = {
        loading: false,
        form: {
          fields: [
            {
              id: 'f1',
              type: 'text',
              inputType: 'richtext',
              paramName: 'desc',
              attributes: { model: 'cmdb' },
            },
            {
              id: 'f2',
              type: 'text',
              inputType: 'plaintext',
              paramName: 'name',
              attributes: { model: 'cmdb' },
            },
          ],
        },
      }
      const result = store.getCmdbFields('cmdb', { exclude: ['richtext'] })
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('name')
    })
  })

  // ── Coverage: getPortalEditableFields inputType exclude on getAssetFields ──

  describe('getAssetFields with only by inputType', () => {
    it('filters by inputType in only', () => {
      const store = useFormStore()
      store.forms['asset'] = {
        loading: false,
        form: {
          fields: [
            {
              id: 'f1',
              type: 'text',
              inputType: 'richtext',
              paramName: 'desc',
              attributes: { model: 'asset' },
            },
            {
              id: 'f2',
              type: 'text',
              inputType: 'plaintext',
              paramName: 'name',
              attributes: { model: 'asset' },
            },
          ],
        },
      }
      const result = store.getAssetFields('asset', { only: ['richtext'] })
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('desc')
    })
  })

  describe('getCmdbFields with only by inputType', () => {
    it('filters by inputType in only', () => {
      const store = useFormStore()
      store.forms['cmdb'] = {
        loading: false,
        form: {
          fields: [
            {
              id: 'f1',
              type: 'text',
              inputType: 'richtext',
              paramName: 'desc',
              attributes: { model: 'cmdb' },
            },
            {
              id: 'f2',
              type: 'text',
              inputType: 'plaintext',
              paramName: 'name',
              attributes: { model: 'cmdb' },
            },
          ],
        },
      }
      const result = store.getCmdbFields('cmdb', { only: ['richtext'] })
      expect(result).toHaveLength(1)
      expect(result[0].paramName).toBe('desc')
    })
  })

  // ── Coverage: fetch with force and additional params ──

  describe('fetch with force and extra params', () => {
    it('passes extra params (excluding force) to API', async () => {
      mockGetFormApi.mockResolvedValueOnce({ fields: [{ id: 'f1' }] })

      const store = useFormStore()
      await store.fetch('request', { force: true, customParam: 'value' })

      expect(mockGetFormApi).toHaveBeenCalledWith('request', false, { customParam: 'value' })
    })

    it('skips API call when data is loaded and force is not set', async () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: { fields: [{ id: 'f1', type: 'text' }] },
      }

      const result = await store.fetch('request')

      expect(mockGetFormApi).not.toHaveBeenCalled()
      expect(result).toEqual({ fields: [{ id: 'f1', type: 'text' }] })
    })

    it('fetches software_license extra module when asset is available', async () => {
      useLicenseStore.mockReturnValue({
        availableModules: ['asset'],
      })
      mockGetFormApi.mockResolvedValue({ fields: [] })

      const store = useFormStore()
      await store.fetch('software_license')

      expect(mockGetFormApi).toHaveBeenCalledWith('software_license', false, {})
    })

    it('fetches asset_movement extra module when asset is available', async () => {
      useLicenseStore.mockReturnValue({
        availableModules: ['asset'],
      })
      mockGetFormApi.mockResolvedValue({ fields: [] })

      const store = useFormStore()
      await store.fetch('asset_movement')

      expect(mockGetFormApi).toHaveBeenCalledWith('asset_movement', false, {})
    })
  })

  // ── Coverage: destroy and re-init lifecycle ──

  describe('destroy and re-init lifecycle', () => {
    it('can re-fetch after destroy', async () => {
      const store = useFormStore()

      // First: load data
      mockGetFormApi.mockResolvedValueOnce({ fields: [{ id: 'f1', type: 'text' }] })
      await store.fetch('request')
      expect(store.forms['request']).toBeDefined()

      // Destroy
      store.destroy()
      expect(store.forms).toEqual({})

      // Re-fetch after destroy
      mockGetFormApi.mockResolvedValueOnce({ fields: [{ id: 'f2', type: 'dropdown' }] })
      const result = await store.fetch('request')
      expect(result).toEqual({ fields: [{ id: 'f2', type: 'dropdown' }] })
      expect(store.forms['request'].loading).toBe(false)
    })

    it('getFormByModule returns default after destroy', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: { id: 1, fields: [{ id: 'f1' }] },
      }

      store.destroy()

      const form = store.getFormByModule('request')
      expect(form).toMatchObject({ fields: [] })
    })
  })

  // ── Coverage: concurrent fetch operations ──

  describe('concurrent fetch operations', () => {
    it('handles concurrent fetches for different modules', async () => {
      const requestForm = { fields: [{ id: 'r1', type: 'text' }] }
      const problemForm = { fields: [{ id: 'p1', type: 'dropdown' }] }
      mockGetFormApi.mockResolvedValueOnce(requestForm).mockResolvedValueOnce(problemForm)

      const store = useFormStore()
      const [result1, result2] = await Promise.all([store.fetch('request'), store.fetch('problem')])

      expect(result1).toEqual(requestForm)
      expect(result2).toEqual(problemForm)
      expect(store.forms['request'].loading).toBe(false)
      expect(store.forms['problem'].loading).toBe(false)
    })

    it('handles concurrent fetches where one fails', async () => {
      mockGetFormApi
        .mockResolvedValueOnce({ fields: [{ id: 'f1' }] })
        .mockRejectedValueOnce(new Error('problem API error'))

      const store = useFormStore()
      const [result1, result2] = await Promise.all([store.fetch('request'), store.fetch('problem')])

      expect(result1).toEqual({ fields: [{ id: 'f1' }] })
      expect(result2).toBeNull()
      expect(store.forms['request'].loading).toBe(false)
      expect(store.forms['problem'].loading).toBe(false)
      expect(store.forms['problem'].form).toEqual({ fields: [] })
    })
  })

  // ── Coverage: getFields with inputType in only filter ──

  describe('getFields only filter with inputType', () => {
    it('includes fields matching inputType in only filter', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: {
          fields: [
            { id: 'f1', type: 'text', inputType: 'richtext', paramName: 'desc' },
            { id: 'f2', type: 'text', inputType: 'plaintext', paramName: 'subject' },
            { id: 'f3', type: 'dropdown', paramName: 'priority' },
          ],
        },
      }
      const result = store.getFields('request', { exclude: [], only: ['richtext'] })
      expect(result).toHaveLength(1)
      expect(result[0].inputType).toBe('richtext')
    })
  })

  // ── Coverage: getFields with no exclude (empty array) and no only ──

  describe('getFields with minimal args', () => {
    it('returns all fields when exclude and only are empty', () => {
      const store = useFormStore()
      store.forms['request'] = {
        loading: false,
        form: {
          fields: [
            { id: 'f1', type: 'text', paramName: 'subject', isSystemField: true },
            { id: 'f2', type: 'section', paramName: 'sec1' },
            { id: 'f3', type: 'label', paramName: 'lbl1' },
          ],
        },
      }
      const result = store.getFields('request', { exclude: [], only: [] })
      expect(result).toHaveLength(3)
    })
  })

  describe('fetch with approvalRef (portal approver, Task 49278)', () => {
    const approvalRef = { model: 'change', id: 7 }

    it('loads the form through the approval endpoint for a portal login', async () => {
      isPortalLogin.mockReturnValue(true)
      mockGetApprovalFormApi.mockResolvedValueOnce({ fields: [{ id: 'f1' }] })

      const store = useFormStore()
      const result = await store.fetch('change', { force: true, approvalRef })

      expect(mockGetApprovalFormApi).toHaveBeenCalledWith('change', 'change', 7)
      expect(mockGetFormApi).not.toHaveBeenCalled()
      expect(result).toEqual({ fields: [{ id: 'f1' }] })
    })

    it('serves later plain fetches from the approval-loaded cache', async () => {
      isPortalLogin.mockReturnValue(true)
      mockGetApprovalFormApi.mockResolvedValueOnce({ fields: [{ id: 'f1' }] })

      const store = useFormStore()
      await store.fetch('change', { force: true, approvalRef })
      await store.fetch('change')

      expect(mockGetFormApi).not.toHaveBeenCalled()
      expect(mockGetApprovalFormApi).toHaveBeenCalledTimes(1)
    })

    it('falls back to the portal form API when the approval endpoint fails', async () => {
      isPortalLogin.mockReturnValue(true)
      mockGetApprovalFormApi.mockRejectedValueOnce(new Error('404'))
      mockGetFormApi.mockResolvedValueOnce({ fields: [{ id: 'f2' }] })

      const store = useFormStore()
      const result = await store.fetch('change', { force: true, approvalRef })

      expect(mockGetFormApi).toHaveBeenCalledWith('change', true, {})
      expect(result).toEqual({ fields: [{ id: 'f2' }] })
    })

    it('ignores approvalRef for technician logins and keeps it out of the query params', async () => {
      mockGetFormApi.mockResolvedValueOnce({ fields: [{ id: 'f1' }] })

      const store = useFormStore()
      await store.fetch('change', { force: true, approvalRef })

      expect(mockGetApprovalFormApi).not.toHaveBeenCalled()
      expect(mockGetFormApi).toHaveBeenCalledWith('change', false, {})
    })
  })
})
