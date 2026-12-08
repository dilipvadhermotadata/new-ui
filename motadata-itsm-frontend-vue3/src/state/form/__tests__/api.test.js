import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockBaseFormApi = vi.fn().mockResolvedValue({ fields: [] })
const mockBaseApprovalFormApi = vi.fn().mockResolvedValue({ fields: [] })
vi.mock('@modules/form/form-api', () => ({
  getFormApi: (...args) => mockBaseFormApi(...args),
  getApprovalFormApi: (...args) => mockBaseApprovalFormApi(...args),
}))

const mockFlattenFields = vi.fn((fields) => fields)
vi.mock('@data/form', () => ({
  flattenFields: (...args) => mockFlattenFields(...args),
  nestFields: vi.fn((fields) => fields),
}))

describe('form/api.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockBaseFormApi.mockResolvedValue({ fields: [] })
    mockFlattenFields.mockImplementation((fields) => fields)
  })

  describe('getFormApi', () => {
    it('calls the base form API with correct arguments', async () => {
      const { getFormApi } = await import('../api.js')
      await getFormApi('request', false, { page: 1 })

      expect(mockBaseFormApi).toHaveBeenCalledWith('request', undefined, { page: 1 }, false)
    })

    it('passes isPublic=true to base form API', async () => {
      const { getFormApi } = await import('../api.js')
      await getFormApi('request', true)

      expect(mockBaseFormApi).toHaveBeenCalledWith('request', undefined, undefined, true)
    })

    it('returns a form with flattened fields', async () => {
      const mockFields = [
        {
          id: 'section1',
          type: 'section',
          children: [{ id: 'f1', type: 'text', paramName: 'name' }],
        },
      ]
      const flatFields = [
        { id: 'section1', type: 'section' },
        { id: 'f1', type: 'text', paramName: 'name' },
      ]
      mockBaseFormApi.mockResolvedValueOnce({ id: 1, name: 'Request Form', fields: mockFields })
      mockFlattenFields.mockReturnValueOnce(flatFields)

      const { getFormApi } = await import('../api.js')
      const result = await getFormApi('request')

      expect(mockFlattenFields).toHaveBeenCalledWith(mockFields)
      expect(result.fields).toEqual(flatFields)
    })

    it('preserves all other form properties from base API response', async () => {
      mockBaseFormApi.mockResolvedValueOnce({
        id: 10,
        name: 'Change Form',
        moduleName: 'change',
        fields: [],
      })

      const { getFormApi } = await import('../api.js')
      const result = await getFormApi('change')

      expect(result.id).toBe(10)
      expect(result.name).toBe('Change Form')
      expect(result.moduleName).toBe('change')
    })

    it('calls flattenFields with the fields from base API response', async () => {
      const fields = [{ id: 'f1', type: 'text' }]
      mockBaseFormApi.mockResolvedValueOnce({ fields })

      const { getFormApi } = await import('../api.js')
      await getFormApi('problem')

      expect(mockFlattenFields).toHaveBeenCalledWith(fields)
    })

    it('returns empty fields array when base API returns no fields', async () => {
      mockBaseFormApi.mockResolvedValueOnce({ fields: [] })
      mockFlattenFields.mockReturnValueOnce([])

      const { getFormApi } = await import('../api.js')
      const result = await getFormApi('request')

      expect(result.fields).toEqual([])
    })

    it('passes undefined params when none provided', async () => {
      const { getFormApi } = await import('../api.js')
      await getFormApi('request')

      expect(mockBaseFormApi).toHaveBeenCalledWith('request', undefined, undefined, undefined)
    })

    it('works with different module names', async () => {
      const { getFormApi } = await import('../api.js')
      await getFormApi('problem')
      expect(mockBaseFormApi).toHaveBeenCalledWith('problem', undefined, undefined, undefined)

      await getFormApi('change')
      expect(mockBaseFormApi).toHaveBeenCalledWith('change', undefined, undefined, undefined)
    })
  })

  describe('getApprovalFormApi', () => {
    it('forwards the approval reference and flattens fields', async () => {
      const nested = [{ id: 's1', children: [{ id: 'f1' }] }]
      mockBaseApprovalFormApi.mockResolvedValueOnce({ id: 1, fields: nested })
      mockFlattenFields.mockReturnValueOnce([{ id: 'f1' }])
      const { getApprovalFormApi } = await import('../api.js')

      const result = await getApprovalFormApi('asset', 'cmdb', 4)

      expect(mockBaseApprovalFormApi).toHaveBeenCalledWith('asset', 'cmdb', 4)
      expect(mockFlattenFields).toHaveBeenCalledWith(nested)
      expect(result).toEqual({ id: 1, fields: [{ id: 'f1' }] })
    })
  })
})
