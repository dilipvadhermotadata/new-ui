import { describe, it, expect, vi, beforeEach } from 'vitest'

// --- hoisted mocks ---
const {
  mockApi,
  mockBuildRelational,
  mockBuildFlat,
  mockTransformForm,
  mockTransformControl,
  mockTransformSystemFieldSupportedData,
  mockTransformDependentFieldOptionsRecursive,
  mockTransformDependentFieldOptions,
  mockIsLoggedIn,
} = vi.hoisted(() => ({
  mockApi: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
  mockBuildRelational: vi.fn((...args) => ({ type: 'relational', args })),
  mockBuildFlat: vi.fn((arr) => ({ type: 'FlatQualificationRest', quals: arr })),
  mockTransformForm: vi.fn((data) => ({
    ...data,
    fields: data.fields || [],
  })),
  mockTransformControl: vi.fn((control) => ({ ...control, transformed: true })),
  mockTransformSystemFieldSupportedData: vi.fn((data) => ({
    ...data,
    transformed: true,
  })),
  mockTransformDependentFieldOptionsRecursive: vi.fn((data) =>
    data.map((d) => ({ ...d, transformedRecursive: true }))
  ),
  mockTransformDependentFieldOptions: vi.fn((data) => ({
    ...data,
    transformedOptions: true,
  })),
  mockIsLoggedIn: vi.fn(() => true),
}))

vi.mock('@api', () => ({ default: mockApi }))

vi.mock('@constants', () => ({
  default: {
    FEEDBACK: 'feedback',
    REQUEST: 'request',
    TASK: 'task',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
  },
}))

vi.mock('@data/form', () => ({
  transformControl: mockTransformControl,
  transformForm: mockTransformForm,
  transformSystemFieldSupportedData: mockTransformSystemFieldSupportedData,
}))

vi.mock('@data/dependent-field-options', () => ({
  transformDependentFieldOptionsRecursive: mockTransformDependentFieldOptionsRecursive,
  transformDependentFieldOptions: mockTransformDependentFieldOptions,
}))

vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: mockBuildRelational,
  buildFlatQualificationStructure: mockBuildFlat,
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (key) => key,
  getRootPluaralTranslator: () => (key) => key,
}))

vi.mock('@utils/auth', () => ({
  isLoggedIn: mockIsLoggedIn,
  isPortalLogin: vi.fn(() => false),
}))

vi.mock('lodash/sortBy', () => ({
  default: (arr, fn) => [...arr].sort((a, b) => fn(a) - fn(b)),
}))

vi.mock('../form-routes', () => ({
  default: [
    {
      path: '/form',
      component: {},
      meta: { moduleName: 'form' },
      children: [
        {
          path: ':moduleName',
          name: 'form',
          component: {},
        },
      ],
    },
  ],
}))

// --- imports (after all vi.mock calls) ---
import config from '../config'
import FormModule from '../form'
import {
  getFormApi,
  getAvailableControlsApi,
  updateFormFieldsApi,
  updateFormFieldApi,
  addFormFieldApi,
  removeFormFieldApi,
  apiFieldTestConnectionApi,
  getDependentValuesApi,
  createDependentValuesApi,
  removeDependentValueApi,
  updateDependentValueApi,
  updateDependentValuesApi,
  getDependentValueApi,
  getSystemFieldSupportedDataApi,
  getCustomFieldSupportedDataApi,
} from '../form-api'
import {
  searchCustomScriptApi,
  createCustomScriptApi,
  getCustomScriptApi,
  updateCustomScriptApi,
  deleteCustomScriptApi,
} from '../custom-script-api'
import { getFieldMappingApi, updateFieldMappingApi } from '../request-field-mapping-api'

// ============================================================
// 1. config.js
// ============================================================
describe('form config', () => {
  it('exports name as form', () => {
    expect(config.name).toBe('form')
  })

  it('exports translationKey as form-module', () => {
    expect(config.translationKey).toBe('form-module')
  })

  it('exports routePrefix as form', () => {
    expect(config.routePrefix).toBe('form')
  })

  it('exports routeNamePrefix as form', () => {
    expect(config.routeNamePrefix).toBe('form')
  })

  it('has expected config properties', () => {
    expect(Object.keys(config)).toEqual(
      expect.arrayContaining(['name', 'translationKey', 'routePrefix', 'routeNamePrefix'])
    )
  })
})

// ============================================================
// 2. form.js (FormModule class)
// ============================================================
describe('FormModule', () => {
  it('is a class that can be instantiated', () => {
    const mod = new FormModule()
    expect(mod).toBeInstanceOf(FormModule)
  })

  it('getName returns form', () => {
    const mod = new FormModule()
    expect(mod.getName()).toBe('form')
  })

  it('getRoutePrefix returns form', () => {
    const mod = new FormModule()
    expect(mod.getRoutePrefix()).toBe('form')
  })

  it('getRouteNamePrefix returns form', () => {
    const mod = new FormModule()
    expect(mod.getRouteNamePrefix()).toBe('form')
  })

  it('getTranslationKey returns form-module', () => {
    const mod = new FormModule()
    expect(mod.getTranslationKey()).toBe('form-module')
  })

  it('getConfig returns the config object', () => {
    const mod = new FormModule()
    const c = mod.getConfig()
    expect(c.name).toBe('form')
    expect(c.routePrefix).toBe('form')
    expect(c.translationKey).toBe('form-module')
    expect(c.routeNamePrefix).toBe('form')
  })

  it('getRoutes returns an array', () => {
    const mod = new FormModule()
    const routes = mod.getRoutes()
    expect(Array.isArray(routes)).toBe(true)
  })

  it('getRoute builds route name with prefix', () => {
    const mod = new FormModule()
    const route = mod.getRoute('builder')
    expect(route.name).toBe('form.builder')
  })

  it('getRoute without routeName returns just prefix', () => {
    const mod = new FormModule()
    const route = mod.getRoute('')
    expect(route.name).toBe('form')
  })

  it('getRoute passes through additional route args', () => {
    const mod = new FormModule()
    const route = mod.getRoute('detail', { params: { id: 1 } })
    expect(route).toEqual({
      name: 'form.detail',
      params: { id: 1 },
    })
  })
})

// ============================================================
// 3. form-api.js
// ============================================================
describe('form-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // --- getFormApi ---
  describe('getFormApi', () => {
    it('calls GET /module/{moduleName}/form', async () => {
      mockApi.get.mockResolvedValue({ fields: [] })
      mockTransformForm.mockReturnValue({ fields: [] })

      await getFormApi('request')

      expect(mockApi.get).toHaveBeenCalledWith(
        '/module/request/form',
        expect.objectContaining({ params: {} })
      )
    })

    it('includes id in URL when provided', async () => {
      mockApi.get.mockResolvedValue({ fields: [] })
      mockTransformForm.mockReturnValue({ fields: [] })

      await getFormApi('request', 42)

      expect(mockApi.get).toHaveBeenCalledWith('/module/request/42/form', expect.anything())
    })

    it('passes additionalParams as query params', async () => {
      mockApi.get.mockResolvedValue({ fields: [] })
      mockTransformForm.mockReturnValue({ fields: [] })

      await getFormApi('request', null, { archived: true })

      expect(mockApi.get).toHaveBeenCalledWith(
        '/module/request/form',
        expect.objectContaining({ params: { archived: true } })
      )
    })

    it('uses /public prefix for a portal form when not logged in', async () => {
      mockIsLoggedIn.mockReturnValueOnce(false)
      mockApi.get.mockResolvedValue({ fields: [] })
      mockTransformForm.mockReturnValue({ fields: [] })

      await getFormApi('request', null, {}, true)

      expect(mockApi.get).toHaveBeenCalledWith('/public/module/request/form', expect.anything())
    })

    it('does not use /public prefix when isPublic is false', async () => {
      mockApi.get.mockResolvedValue({ fields: [] })
      mockTransformForm.mockReturnValue({ fields: [] })

      await getFormApi('request', null, {}, false)

      expect(mockApi.get).toHaveBeenCalledWith('/module/request/form', expect.anything())
    })

    it('calls transformForm on the response', async () => {
      const rawResponse = { fields: [{ id: 1 }] }
      mockApi.get.mockResolvedValue(rawResponse)
      mockTransformForm.mockReturnValue({ fields: [{ id: 1 }] })

      await getFormApi('request')

      expect(mockTransformForm).toHaveBeenCalledWith(rawResponse)
    })

    it('adds canEditName true for feedback module fields', async () => {
      mockApi.get.mockResolvedValue({ fields: [{ id: 1, name: 'rating' }] })
      mockTransformForm.mockReturnValue({
        fields: [{ id: 1, name: 'rating' }],
      })

      const result = await getFormApi('feedback')

      expect(result.fields[0].canEditName).toBe(true)
    })

    it('does not add canEditName for non-feedback modules', async () => {
      mockApi.get.mockResolvedValue({ fields: [{ id: 1, name: 'subject' }] })
      mockTransformForm.mockReturnValue({
        fields: [{ id: 1, name: 'subject' }],
      })

      const result = await getFormApi('request')

      expect(result.fields[0].canEditName).toBeUndefined()
    })
  })

  // --- getAvailableControlsApi ---
  describe('getAvailableControlsApi', () => {
    it('calls GET {moduleName}/field/supportedData', async () => {
      mockApi.get.mockResolvedValue({ objectList: [{ id: 1, type: 'text' }] })

      await getAvailableControlsApi('request')

      expect(mockApi.get).toHaveBeenCalledWith('request/field/supportedData')
    })

    it('transforms each control via transformControl', async () => {
      mockApi.get.mockResolvedValue({
        objectList: [
          { id: 1, type: 'text' },
          { id: 2, type: 'dropdown' },
        ],
      })

      const result = await getAvailableControlsApi('request')

      expect(mockTransformControl).toHaveBeenCalledTimes(2)
      expect(result).toHaveLength(2)
      expect(result[0]).toHaveProperty('transformed', true)
    })

    it('handles empty objectList gracefully', async () => {
      mockApi.get.mockResolvedValue({ objectList: [] })

      const result = await getAvailableControlsApi('request')

      expect(result).toEqual([])
    })

    it('handles missing objectList gracefully', async () => {
      mockApi.get.mockResolvedValue({})

      const result = await getAvailableControlsApi('request')

      expect(result).toEqual([])
    })
  })

  // --- updateFormFieldsApi ---
  describe('updateFormFieldsApi', () => {
    it('calls PATCH /field/bulk/update with data', async () => {
      mockApi.patch.mockResolvedValue({})
      const data = { fields: [{ id: 1 }] }

      await updateFormFieldsApi(data)

      expect(mockApi.patch).toHaveBeenCalledWith(
        '/field/bulk/update',
        data,
        expect.objectContaining({
          notify: true,
          message: expect.any(String),
        })
      )
    })

    it('respects showMessage parameter as false', async () => {
      mockApi.patch.mockResolvedValue({})

      await updateFormFieldsApi({}, false)

      expect(mockApi.patch).toHaveBeenCalledWith(
        '/field/bulk/update',
        {},
        expect.objectContaining({ notify: false })
      )
    })
  })

  // --- updateFormFieldApi ---
  describe('updateFormFieldApi', () => {
    it('calls PATCH /field/{id} with field data', async () => {
      mockApi.patch.mockResolvedValue({})
      const field = { id: 5, name: 'subject' }

      await updateFormFieldApi(field)

      expect(mockApi.patch).toHaveBeenCalledWith(
        '/field/5',
        field,
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  // --- addFormFieldApi ---
  describe('addFormFieldApi', () => {
    it('calls POST {formId}/field with field data', async () => {
      mockApi.post.mockResolvedValue({})
      const field = { name: 'newField', type: 'text' }

      await addFormFieldApi(10, field)

      expect(mockApi.post).toHaveBeenCalledWith(
        '10/field',
        field,
        expect.objectContaining({
          message: expect.any(String),
          notify: true,
        })
      )
    })

    it('respects notify parameter as false', async () => {
      mockApi.post.mockResolvedValue({})

      await addFormFieldApi(10, { name: 'x' }, false)

      expect(mockApi.post).toHaveBeenCalledWith(
        '10/field',
        { name: 'x' },
        expect.objectContaining({ notify: false })
      )
    })
  })

  // --- removeFormFieldApi ---
  describe('removeFormFieldApi', () => {
    it('calls DELETE /field/{id}', async () => {
      mockApi.delete.mockResolvedValue({})
      const field = { id: 7 }

      await removeFormFieldApi(field)

      expect(mockApi.delete).toHaveBeenCalledWith(
        '/field/7',
        expect.objectContaining({
          message: expect.any(String),
          notify: true,
        })
      )
    })

    it('respects notify parameter as false', async () => {
      mockApi.delete.mockResolvedValue({})

      await removeFormFieldApi({ id: 7 }, false)

      expect(mockApi.delete).toHaveBeenCalledWith(
        '/field/7',
        expect.objectContaining({ notify: false })
      )
    })
  })

  // --- apiFieldTestConnectionApi ---
  describe('apiFieldTestConnectionApi', () => {
    it('calls POST /apifield/{moduleName}/testconnection with url', async () => {
      mockApi.post.mockResolvedValue({})

      await apiFieldTestConnectionApi('https://example.com', 'request')

      expect(mockApi.post).toHaveBeenCalledWith(
        '/apifield/request/testconnection',
        { url: 'https://example.com' },
        { notify: false }
      )
    })

    it('defaults moduleName to request when not provided', async () => {
      mockApi.post.mockResolvedValue({})

      await apiFieldTestConnectionApi('https://test.com')

      expect(mockApi.post).toHaveBeenCalledWith(
        '/apifield/request/testconnection',
        { url: 'https://test.com' },
        { notify: false }
      )
    })
  })

  // --- getDependentValuesApi ---
  describe('getDependentValuesApi', () => {
    it('calls GET {fieldId}/dependentvalue', async () => {
      mockApi.get.mockResolvedValue([])

      await getDependentValuesApi(100)

      expect(mockApi.get).toHaveBeenCalledWith('100/dependentvalue', {
        loader: false,
        notify: false,
      })
    })

    it('sorts data by objOrder and transforms recursively', async () => {
      const rawData = [
        { node: { objOrder: 2 }, id: 2 },
        { node: { objOrder: 1 }, id: 1 },
      ]
      mockApi.get.mockResolvedValue(rawData)

      await getDependentValuesApi(100)

      expect(mockTransformDependentFieldOptionsRecursive).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ id: 1 }),
          expect.objectContaining({ id: 2 }),
        ])
      )
    })
  })

  // --- createDependentValuesApi ---
  describe('createDependentValuesApi', () => {
    it('calls POST {fieldId}/dependentvalue/bulk/create', async () => {
      mockApi.post.mockResolvedValue({ objectList: [{ id: 1 }] })

      await createDependentValuesApi(50, { options: [] })

      expect(mockApi.post).toHaveBeenCalledWith(
        '50/dependentvalue/bulk/create',
        { options: [] },
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('transforms each item in objectList', async () => {
      mockApi.post.mockResolvedValue({
        objectList: [{ id: 1 }, { id: 2 }],
      })

      const result = await createDependentValuesApi(50, {})

      expect(mockTransformDependentFieldOptions).toHaveBeenCalledTimes(2)
      expect(result).toHaveLength(2)
    })

    it('handles missing objectList', async () => {
      mockApi.post.mockResolvedValue({})

      const result = await createDependentValuesApi(50, {})

      expect(result).toEqual([])
    })
  })

  // --- removeDependentValueApi ---
  describe('removeDependentValueApi', () => {
    it('calls DELETE {fieldId}/dependentvalue/{id}', async () => {
      mockApi.delete.mockResolvedValue({})

      await removeDependentValueApi(50, { id: 3 })

      expect(mockApi.delete).toHaveBeenCalledWith(
        '50/dependentvalue/3',
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  // --- updateDependentValueApi ---
  describe('updateDependentValueApi', () => {
    it('calls PATCH {fieldId}/dependentvalue/{id} with only name', async () => {
      mockApi.patch.mockResolvedValue({ id: 3, name: 'Updated' })

      await updateDependentValueApi(50, { id: 3, name: 'Updated', extra: 'x' })

      expect(mockApi.patch).toHaveBeenCalledWith(
        '50/dependentvalue/3',
        { name: 'Updated' },
        expect.objectContaining({ message: expect.any(String) })
      )
    })

    it('transforms the response', async () => {
      mockApi.patch.mockResolvedValue({ id: 3, name: 'Updated' })

      const result = await updateDependentValueApi(50, {
        id: 3,
        name: 'Updated',
      })

      expect(mockTransformDependentFieldOptions).toHaveBeenCalledWith({
        id: 3,
        name: 'Updated',
      })
      expect(result).toHaveProperty('transformedOptions', true)
    })
  })

  // --- updateDependentValuesApi ---
  describe('updateDependentValuesApi', () => {
    it('calls PATCH {fieldId}/dependentvalue/bulk/update with indexed data', async () => {
      mockApi.patch.mockResolvedValue({})
      const data = [
        { id: 10, name: 'Option A' },
        { id: 20, name: 'Option B' },
      ]

      await updateDependentValuesApi(50, data)

      expect(mockApi.patch).toHaveBeenCalledWith(
        '50/dependentvalue/bulk/update',
        {
          10: { name: 'Option A', objOrder: 1 },
          20: { name: 'Option B', objOrder: 2 },
        },
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  // --- getDependentValueApi ---
  describe('getDependentValueApi', () => {
    it('calls GET {fieldId}/dependentvalue/{id}', async () => {
      mockApi.get.mockResolvedValue({ id: 3, name: 'Val' })

      await getDependentValueApi(50, 3)

      expect(mockApi.get).toHaveBeenCalledWith('50/dependentvalue/3')
    })

    it('transforms the response', async () => {
      mockApi.get.mockResolvedValue({ id: 3, name: 'Val' })

      const result = await getDependentValueApi(50, 3)

      expect(mockTransformDependentFieldOptions).toHaveBeenCalledWith({
        id: 3,
        name: 'Val',
      })
      expect(result).toHaveProperty('transformedOptions', true)
    })
  })

  // --- getSystemFieldSupportedDataApi ---
  describe('getSystemFieldSupportedDataApi', () => {
    it('calls GET /supporteddata/systemfield/{moduleName}', async () => {
      mockApi.get.mockResolvedValue([{ id: 1, type: 'system' }])

      await getSystemFieldSupportedDataApi('request')

      expect(mockApi.get).toHaveBeenCalledWith('/supporteddata/systemfield/request')
    })

    it('transforms each supported data item', async () => {
      mockApi.get.mockResolvedValue([
        { id: 1, type: 'a' },
        { id: 2, type: 'b' },
      ])

      const result = await getSystemFieldSupportedDataApi('request')

      expect(mockTransformSystemFieldSupportedData).toHaveBeenCalledTimes(2)
      expect(result).toHaveLength(2)
      expect(result[0]).toHaveProperty('transformed', true)
    })

    it('handles null response gracefully', async () => {
      mockApi.get.mockResolvedValue(null)

      const result = await getSystemFieldSupportedDataApi('request')

      expect(result).toEqual([])
    })
  })

  // --- getCustomFieldSupportedDataApi ---
  describe('getCustomFieldSupportedDataApi', () => {
    it('calls GET {moduleName}/supporteddata/customfield/{fieldType}', async () => {
      mockApi.get.mockResolvedValue([])

      await getCustomFieldSupportedDataApi('request', 'dropdown')

      expect(mockApi.get).toHaveBeenCalledWith('request/supporteddata/customfield/dropdown')
    })

    it('maps response to text/key objects', async () => {
      mockApi.get.mockResolvedValue([
        { displayName: 'Category', fieldReferenceType: 'category_ref' },
        { displayName: 'Status', fieldReferenceType: 'status_ref' },
      ])

      const result = await getCustomFieldSupportedDataApi('request', 'dropdown')

      expect(result).toEqual([
        { text: 'Category', key: 'category_ref' },
        { text: 'Status', key: 'status_ref' },
      ])
    })
  })
})

// ============================================================
// 4. custom-script-api.js
// ============================================================
describe('custom-script-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockIsLoggedIn.mockReturnValue(true)
  })

  // --- searchCustomScriptApi ---
  describe('searchCustomScriptApi', () => {
    it('calls POST /customscript/search/byqual when logged in', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await searchCustomScriptApi({}, 10, 0)

      expect(mockApi.post).toHaveBeenCalledWith(
        '/customscript/search/byqual',
        { qualDetails: undefined },
        expect.objectContaining({
          params: { offset: 0, size: 10 },
          notify: false,
        })
      )
    })

    it('calls POST /public/customscript/search/byqual when not logged in', async () => {
      mockIsLoggedIn.mockReturnValue(false)
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await searchCustomScriptApi({}, 10, 0)

      expect(mockApi.post).toHaveBeenCalledWith(
        '/public/customscript/search/byqual',
        expect.anything(),
        expect.anything()
      )
    })

    it('uses default limit of 1000 when limit is undefined', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await searchCustomScriptApi({}, undefined, 5)

      expect(mockApi.post).toHaveBeenCalledWith(
        '/customscript/search/byqual',
        expect.anything(),
        expect.objectContaining({
          params: { offset: 5, size: 1000 },
        })
      )
    })

    it('uses offset 0 when offset is not provided', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await searchCustomScriptApi({}, 50)

      expect(mockApi.post).toHaveBeenCalledWith(
        '/customscript/search/byqual',
        expect.anything(),
        expect.objectContaining({
          params: { offset: 0, size: 50 },
        })
      )
    })

    it('builds qualifications when filter has ids', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await searchCustomScriptApi({ ids: [1, 2, 3] }, 10, 0)

      expect(mockBuildRelational).toHaveBeenCalledWith('id', 'in', [1, 2, 3], 'long', 'db')
      expect(mockBuildFlat).toHaveBeenCalled()
    })

    it('builds qualifications when filter has name', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await searchCustomScriptApi({ name: 'test' }, 10, 0)

      expect(mockBuildRelational).toHaveBeenCalledWith('name', 'contains', 'test', 'string', 'db')
      expect(mockBuildFlat).toHaveBeenCalled()
    })

    it('builds qualifications for both ids and name', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await searchCustomScriptApi({ ids: [1], name: 'test' }, 10, 0)

      expect(mockBuildRelational).toHaveBeenCalledTimes(2)
      expect(mockBuildFlat).toHaveBeenCalledWith(
        expect.arrayContaining([expect.objectContaining({ type: 'relational' })])
      )
    })

    it('does not build qualifications when filter is empty', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await searchCustomScriptApi({}, 10, 0)

      expect(mockBuildRelational).not.toHaveBeenCalled()
    })

    it('transforms objectList items', async () => {
      mockApi.post.mockResolvedValue({
        objectList: [
          {
            id: 1,
            name: 'Script 1',
            description: 'Desc',
            content: 'code',
            createdTime: 1000,
            extraField: 'ignored',
          },
        ],
        totalCount: 1,
      })

      const result = await searchCustomScriptApi({}, 10, 0)

      expect(result.items).toHaveLength(1)
      expect(result.items[0]).toEqual({
        id: 1,
        name: 'Script 1',
        description: 'Desc',
        content: 'code',
        createdAt: 1000,
      })
      expect(result.items[0]).not.toHaveProperty('extraField')
      expect(result.total).toBe(1)
    })

    it('returns empty items when objectList is missing', async () => {
      mockApi.post.mockResolvedValue({ totalCount: 0 })

      const result = await searchCustomScriptApi({}, 10, 0)

      expect(result.items).toEqual([])
    })

    it('passes additionalUrlParams to the request', async () => {
      mockApi.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await searchCustomScriptApi({}, 10, 0, { moduleName: 'request' })

      expect(mockApi.post).toHaveBeenCalledWith(
        '/customscript/search/byqual',
        expect.anything(),
        expect.objectContaining({
          params: { offset: 0, size: 10, moduleName: 'request' },
        })
      )
    })
  })

  // --- createCustomScriptApi ---
  describe('createCustomScriptApi', () => {
    it('calls POST /customscript with transformed data', async () => {
      mockApi.post.mockResolvedValue({
        id: 1,
        name: 'New Script',
        description: 'Desc',
        content: 'code',
        createdTime: 1000,
      })

      const data = {
        id: 1,
        name: 'New Script',
        description: 'Desc',
        content: 'code',
        extraField: 'should be stripped',
      }

      const result = await createCustomScriptApi(data)

      expect(mockApi.post).toHaveBeenCalledWith(
        '/customscript',
        { id: 1, name: 'New Script', description: 'Desc', content: 'code' },
        expect.objectContaining({ message: expect.any(String) })
      )
      expect(result).toHaveProperty('id', 1)
      expect(result).toHaveProperty('createdAt', 1000)
      expect(result).not.toHaveProperty('extraField')
    })
  })

  // --- getCustomScriptApi ---
  describe('getCustomScriptApi', () => {
    it('calls GET /customscript/{id} and transforms response', async () => {
      mockApi.get.mockResolvedValue({
        id: 5,
        name: 'Script 5',
        description: 'Desc',
        content: 'code',
        createdTime: 2000,
      })

      const result = await getCustomScriptApi(5)

      expect(mockApi.get).toHaveBeenCalledWith('/customscript/5')
      expect(result).toEqual({
        id: 5,
        name: 'Script 5',
        description: 'Desc',
        content: 'code',
        createdAt: 2000,
      })
    })
  })

  // --- updateCustomScriptApi ---
  describe('updateCustomScriptApi', () => {
    it('calls PATCH /customscript/{id} with transformed data', async () => {
      mockApi.patch.mockResolvedValue({
        id: 5,
        name: 'Updated',
        description: 'Updated desc',
        content: 'new code',
        createdTime: 3000,
      })

      const data = {
        id: 5,
        name: 'Updated',
        description: 'Updated desc',
        content: 'new code',
        extra: 'stripped',
      }

      const result = await updateCustomScriptApi(data)

      expect(mockApi.patch).toHaveBeenCalledWith(
        '/customscript/5',
        {
          id: 5,
          name: 'Updated',
          description: 'Updated desc',
          content: 'new code',
        },
        expect.objectContaining({ message: expect.any(String) })
      )
      expect(result).toHaveProperty('id', 5)
      expect(result).toHaveProperty('createdAt', 3000)
      expect(result).not.toHaveProperty('extra')
    })
  })

  // --- deleteCustomScriptApi ---
  describe('deleteCustomScriptApi', () => {
    it('calls DELETE /customscript/{id}', async () => {
      mockApi.delete.mockResolvedValue({})

      await deleteCustomScriptApi(5)

      expect(mockApi.delete).toHaveBeenCalledWith(
        '/customscript/5',
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })
})

// ============================================================
// 5. request-field-mapping-api.js
// ============================================================
describe('request-field-mapping-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // --- getFieldMappingApi ---
  describe('getFieldMappingApi', () => {
    it('calls GET /fieldmapping/{source}/{destination}', async () => {
      mockApi.get.mockResolvedValue({})

      await getFieldMappingApi('request', 'change')

      expect(mockApi.get).toHaveBeenCalledWith(
        '/fieldmapping/request/change',
        expect.objectContaining({ params: {} })
      )
    })

    it('passes additionalUrlParams as query params', async () => {
      mockApi.get.mockResolvedValue({})

      await getFieldMappingApi('request', 'change', { includeSystem: true })

      expect(mockApi.get).toHaveBeenCalledWith(
        '/fieldmapping/request/change',
        expect.objectContaining({ params: { includeSystem: true } })
      )
    })
  })

  // --- updateFieldMappingApi ---
  describe('updateFieldMappingApi', () => {
    it('calls PATCH /fieldmapping/{id} with data', async () => {
      mockApi.patch.mockResolvedValue({})
      const data = { id: 10, mappings: [{ sourceField: 'a', destField: 'b' }] }

      await updateFieldMappingApi(data)

      expect(mockApi.patch).toHaveBeenCalledWith(
        '/fieldmapping/10',
        data,
        expect.objectContaining({
          notify: true,
          message: expect.any(String),
        })
      )
    })

    it('respects showMessage parameter as false', async () => {
      mockApi.patch.mockResolvedValue({})

      await updateFieldMappingApi({ id: 10 }, false)

      expect(mockApi.patch).toHaveBeenCalledWith(
        '/fieldmapping/10',
        { id: 10 },
        expect.objectContaining({ notify: false })
      )
    })
  })
})
