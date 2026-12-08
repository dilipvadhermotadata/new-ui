import { describe, it, expect, vi, beforeEach } from 'vitest'

const { mockApi } = vi.hoisted(() => ({
  mockApi: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

const {
  mockTransformControl,
  mockTransformForm,
  mockTransformSystemFieldSupportedData,
  mockTransformDependentRecursive,
  mockTransformDependentOptions,
} = vi.hoisted(() => ({
  mockTransformControl: vi.fn((d) => ({ ...d, ctrl: true })),
  mockTransformForm: vi.fn((d) => ({ fields: d.fields || [], ...d, formed: true })),
  mockTransformSystemFieldSupportedData: vi.fn((d) => ({ ...d, sysSupp: true })),
  mockTransformDependentRecursive: vi.fn((d) => ({ ...d, recursive: true })),
  mockTransformDependentOptions: vi.fn((d) => ({ ...d, depOpt: true })),
}))

const { mockGetRootTranslator, mockGetRootPluaralTranslator } = vi.hoisted(() => ({
  mockGetRootTranslator: vi.fn(() => (key) => key),
  mockGetRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@api', () => ({ default: mockApi }))
vi.mock('@constants', () => ({ default: { FEEDBACK: 'feedback' } }))
vi.mock('@data/form', () => ({
  transformControl: mockTransformControl,
  transformForm: mockTransformForm,
  transformSystemFieldSupportedData: mockTransformSystemFieldSupportedData,
}))
vi.mock('@data/dependent-field-options', () => ({
  transformDependentFieldOptionsRecursive: mockTransformDependentRecursive,
  transformDependentFieldOptions: mockTransformDependentOptions,
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: mockGetRootTranslator,
  getRootPluaralTranslator: mockGetRootPluaralTranslator,
}))
const { mockIsLoggedIn } = vi.hoisted(() => ({ mockIsLoggedIn: vi.fn(() => true) }))
vi.mock('@utils/auth', () => ({ isPortalLogin: vi.fn(() => false), isLoggedIn: mockIsLoggedIn }))

import {
  getFormApi,
  getApprovalFormApi,
  getAvailableControlsApi,
  updateFormFieldsApi,
  updateFormFieldApi,
  addFormFieldApi,
  getFormFieldApi,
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

describe('form-api', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getFormApi', () => {
    it('GETs /module/{moduleName}/{id}/form with params', async () => {
      mockApi.get.mockResolvedValue({ fields: [{ id: 1 }] })
      await getFormApi('request', 5, { lang: 'en' })
      expect(mockApi.get).toHaveBeenCalledWith('/module/request/5/form', {
        params: { lang: 'en' },
      })
    })

    it('omits id segment when no id', async () => {
      mockApi.get.mockResolvedValue({ fields: [] })
      await getFormApi('request')
      expect(mockApi.get.mock.calls[0][0]).toBe('/module/request/form')
    })

    it('prefixes /public for a portal form when not logged in (guest)', async () => {
      mockIsLoggedIn.mockReturnValueOnce(false)
      mockApi.get.mockResolvedValue({ fields: [] })
      await getFormApi('request', undefined, {}, true)
      expect(mockApi.get.mock.calls[0][0]).toBe('/public/module/request/form')
    })

    it('prefixes /cportal for a portal form when logged in', async () => {
      mockApi.get.mockResolvedValue({ fields: [] })
      await getFormApi('service_catalog', 7, {}, true)
      expect(mockApi.get.mock.calls[0][0]).toBe('/cportal/module/service_catalog/7/form')
    })

    it('uses no prefix for a technician form, without checking login', async () => {
      mockApi.get.mockResolvedValue({ fields: [] })
      await getFormApi('request', undefined, {}, false)
      expect(mockApi.get.mock.calls[0][0]).toBe('/module/request/form')
      expect(mockIsLoggedIn).not.toHaveBeenCalled()
    })

    it('marks all fields canEditName=true for FEEDBACK module', async () => {
      mockApi.get.mockResolvedValue({ fields: [{ id: 1 }, { id: 2 }] })
      const result = await getFormApi('feedback', 5)
      expect(result.fields.every((f) => f.canEditName === true)).toBe(true)
    })

    it('does NOT add canEditName for non-feedback modules', async () => {
      mockApi.get.mockResolvedValue({ fields: [{ id: 1 }] })
      const result = await getFormApi('request', 5)
      expect(result.fields[0].canEditName).toBeUndefined()
    })
  })

  describe('getApprovalFormApi', () => {
    it('GETs the approver-scoped portal form silently', async () => {
      mockApi.get.mockResolvedValue({ fields: [{ id: 1 }] })
      await getApprovalFormApi('asset', 'asset_hardware', 3)
      expect(mockApi.get).toHaveBeenCalledWith('/cportal/module/asset/form/asset_hardware/3', {
        notify: false,
      })
    })

    it('returns the transformed form', async () => {
      mockApi.get.mockResolvedValue({ fields: [{ id: 1 }] })
      const result = await getApprovalFormApi('change', 'change', 9)
      expect(mockTransformForm).toHaveBeenCalledWith({ fields: [{ id: 1 }] })
      expect(result.formed).toBe(true)
    })
  })

  describe('getAvailableControlsApi', () => {
    it('GETs {moduleName}/field/supportedData and transforms each control', async () => {
      mockApi.get.mockResolvedValue({ objectList: [{ id: 1 }, { id: 2 }] })
      const r = await getAvailableControlsApi('request')
      expect(mockApi.get).toHaveBeenCalledWith('request/field/supportedData')
      expect(mockTransformControl).toHaveBeenCalledTimes(2)
      expect(r).toHaveLength(2)
    })

    it('returns empty array when objectList is missing', async () => {
      mockApi.get.mockResolvedValue({})
      const r = await getAvailableControlsApi('request')
      expect(r).toEqual([])
    })
  })

  describe('updateFormFieldsApi', () => {
    it('PATCHes /field/bulk/update and respects showMessage flag', async () => {
      mockApi.patch.mockResolvedValue({})
      await updateFormFieldsApi({ a: 1 }, false)
      expect(mockApi.patch).toHaveBeenCalledWith(
        '/field/bulk/update',
        { a: 1 },
        expect.objectContaining({ notify: false, message: expect.any(String) })
      )
    })

    it('defaults showMessage=true', async () => {
      mockApi.patch.mockResolvedValue({})
      await updateFormFieldsApi({ a: 1 })
      expect(mockApi.patch.mock.calls[0][2].notify).toBe(true)
    })
  })

  describe('updateFormFieldApi', () => {
    it('PATCHes /field/{id}', async () => {
      mockApi.patch.mockResolvedValue({})
      await updateFormFieldApi({ id: 7, name: 'a' })
      expect(mockApi.patch).toHaveBeenCalledWith(
        '/field/7',
        { id: 7, name: 'a' },
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  describe('addFormFieldApi', () => {
    it('POSTs {formId}/field with notify flag', async () => {
      mockApi.post.mockResolvedValue({})
      await addFormFieldApi(3, { id: 1 }, false)
      expect(mockApi.post).toHaveBeenCalledWith(
        '3/field',
        { id: 1 },
        expect.objectContaining({ notify: false })
      )
    })
  })

  describe('getFormFieldApi', () => {
    it('GETs /field/{fieldId} with loader and notify disabled', async () => {
      mockApi.get.mockResolvedValue({})
      await getFormFieldApi(11)
      expect(mockApi.get).toHaveBeenCalledWith('/field/11', { loader: false, notify: false })
    })
  })

  describe('removeFormFieldApi', () => {
    it('DELETEs /field/{id}', async () => {
      mockApi.delete.mockResolvedValue({})
      await removeFormFieldApi({ id: 4 })
      expect(mockApi.delete).toHaveBeenCalledWith(
        '/field/4',
        expect.objectContaining({ message: expect.any(String), notify: true })
      )
    })
  })

  describe('apiFieldTestConnectionApi', () => {
    it('POSTs /apifield/{moduleName}/testconnection with url and default request module', async () => {
      mockApi.post.mockResolvedValue({})
      await apiFieldTestConnectionApi('http://x')
      expect(mockApi.post).toHaveBeenCalledWith(
        '/apifield/request/testconnection',
        { url: 'http://x' },
        { notify: false }
      )
    })

    it('uses provided moduleName', async () => {
      mockApi.post.mockResolvedValue({})
      await apiFieldTestConnectionApi('http://x', 'change')
      expect(mockApi.post.mock.calls[0][0]).toBe('/apifield/change/testconnection')
    })
  })

  describe('getDependentValuesApi', () => {
    it('GETs {fieldId}/dependentvalue then sorts and transforms recursively', async () => {
      mockApi.get.mockResolvedValue([{ node: { objOrder: 2 } }, { node: { objOrder: 1 } }])
      await getDependentValuesApi(5)
      expect(mockApi.get).toHaveBeenCalledWith('5/dependentvalue', {
        loader: false,
        notify: false,
      })
      expect(mockTransformDependentRecursive).toHaveBeenCalled()
      const sortedArg = mockTransformDependentRecursive.mock.calls[0][0]
      expect(sortedArg[0].node.objOrder).toBe(1)
      expect(sortedArg[1].node.objOrder).toBe(2)
    })
  })

  describe('createDependentValuesApi', () => {
    it('POSTs {fieldId}/dependentvalue/bulk/create and maps options', async () => {
      mockApi.post.mockResolvedValue({ objectList: [{ id: 1 }, { id: 2 }] })
      const r = await createDependentValuesApi(7, [{}, {}])
      expect(mockApi.post.mock.calls[0][0]).toBe('7/dependentvalue/bulk/create')
      expect(r).toHaveLength(2)
      expect(mockTransformDependentOptions).toHaveBeenCalledTimes(2)
    })

    it('returns empty array when objectList is missing', async () => {
      mockApi.post.mockResolvedValue({})
      const r = await createDependentValuesApi(7, [])
      expect(r).toEqual([])
    })
  })

  describe('removeDependentValueApi', () => {
    it('DELETEs {fieldId}/dependentvalue/{id}', async () => {
      mockApi.delete.mockResolvedValue({})
      await removeDependentValueApi(5, { id: 9 })
      expect(mockApi.delete).toHaveBeenCalledWith(
        '5/dependentvalue/9',
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  describe('updateDependentValueApi', () => {
    it('PATCHes only name and transforms result', async () => {
      mockApi.patch.mockResolvedValue({ id: 1, name: 'new' })
      const r = await updateDependentValueApi(2, { id: 9, name: 'new', extraField: 'ignored' })
      expect(mockApi.patch.mock.calls[0][0]).toBe('2/dependentvalue/9')
      expect(mockApi.patch.mock.calls[0][1]).toEqual({ name: 'new' })
      expect(r).toEqual({ id: 1, name: 'new', depOpt: true })
    })
  })

  describe('updateDependentValuesApi', () => {
    it('PATCHes /dependentvalue/bulk/update with id->{name,objOrder} map', async () => {
      mockApi.patch.mockResolvedValue({})
      await updateDependentValuesApi(3, [
        { id: 1, name: 'a' },
        { id: 2, name: 'b' },
      ])
      expect(mockApi.patch.mock.calls[0][1]).toEqual({
        1: { name: 'a', objOrder: 1 },
        2: { name: 'b', objOrder: 2 },
      })
    })
  })

  describe('getDependentValueApi', () => {
    it('GETs {fieldId}/dependentvalue/{id} and transforms', async () => {
      mockApi.get.mockResolvedValue({ id: 1 })
      const r = await getDependentValueApi(5, 9)
      expect(mockApi.get).toHaveBeenCalledWith('5/dependentvalue/9')
      expect(r).toEqual({ id: 1, depOpt: true })
    })
  })

  describe('getSystemFieldSupportedDataApi', () => {
    it('GETs /supporteddata/systemfield/{moduleName} and transforms each item', async () => {
      mockApi.get.mockResolvedValue([{ x: 1 }, { x: 2 }])
      const r = await getSystemFieldSupportedDataApi('request')
      expect(mockApi.get).toHaveBeenCalledWith('/supporteddata/systemfield/request')
      expect(r).toHaveLength(2)
    })

    it('returns empty array when response is null/undefined', async () => {
      mockApi.get.mockResolvedValue(null)
      const r = await getSystemFieldSupportedDataApi('request')
      expect(r).toEqual([])
    })
  })

  describe('getCustomFieldSupportedDataApi', () => {
    it('GETs {moduleName}/supporteddata/customfield/{fieldType} and remaps to text/key shape', async () => {
      mockApi.get.mockResolvedValue([
        { displayName: 'Foo', fieldReferenceType: 'foo' },
        { displayName: 'Bar', fieldReferenceType: 'bar' },
      ])
      const r = await getCustomFieldSupportedDataApi('request', 'string')
      expect(mockApi.get).toHaveBeenCalledWith('request/supporteddata/customfield/string')
      expect(r).toEqual([
        { text: 'Foo', key: 'foo' },
        { text: 'Bar', key: 'bar' },
      ])
    })
  })
})

describe('getDependentValuesApi on the support portal', () => {
  it('calls /cportal/7/dependentvalue', async () => {
    const { isPortalLogin } = await import('@utils/auth')
    isPortalLogin.mockReturnValueOnce(true)
    mockApi.get.mockResolvedValueOnce({})
    await getDependentValuesApi(7)
    expect(mockApi.get).toHaveBeenCalledWith('/cportal/7/dependentvalue', expect.anything())
  })
})
