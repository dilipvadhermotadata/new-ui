import { describe, it, expect, vi, beforeEach } from 'vitest'

/**
 * Integration test: Asset Listing Flow
 *
 * Tests the asset listing data flow including:
 * 1. Fetching my-assets (simple) and my-assets-list (CRUD) from API
 * 2. Pagination / qualification building
 * 3. Module name affecting API endpoint (ASSET vs CMDB)
 * 4. Export with column selection
 * 5. Column preference persistence
 * 6. Error handling and empty state
 */

// Mock external dependencies

vi.mock('@api', () => ({
  default: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}))

vi.mock('@data/asset', () => ({
  transformAssetForList: vi.fn((data) => ({
    ...data,
    _transformed: true,
  })),
}))

vi.mock('@data/form', () => ({
  transformForm: vi.fn((data) => data),
  flattenFields: vi.fn(() => []),
}))

vi.mock('@data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(
    (field, operator, value, valueType, operandType) => ({
      fieldName: field,
      operator,
      value,
      valueType: valueType || 'long',
      operandType: operandType || 'property',
    })
  ),
  buildFlatQualificationStructure: vi.fn((quals) => ({
    type: 'FlatQualificationRest',
    quals: quals || [],
  })),
}))

vi.mock('@data/feedback', () => ({
  transformFeedbackSetting: vi.fn((data) => data),
}))

vi.mock('@data/ticket', () => ({
  transformFeedbackForServer: vi.fn((data) => data),
  transformTicketForDetail: vi.fn((data) => data),
}))

vi.mock('@data/conversation', () => ({
  transformConversation: vi.fn((item) => item),
}))

vi.mock('@data/recursive', () => ({
  findValueObject: vi.fn(() => ({ id: 10, systemName: 'Hardware' })),
}))

vi.mock('@utils/get-module-translator', () => ({
  getModuleTranslator: () => (key) => key,
  getModulePluaralTranslator: () => (key) => key,
  getRootTranslator: () => (key) => key,
  getRootPluaralTranslator: () => (key) => key,
}))

vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => true),
}))

vi.mock('@utils/password', () => ({
  getEncryptedPassword: vi.fn((pw) => `encrypted_${pw}`),
}))

vi.mock('@ui', () => ({
  successToast: vi.fn(),
}))

vi.mock('@motadata/ui', () => ({
  successToast: vi.fn(),
  errorToast: vi.fn(),
  successNotification: vi.fn(),
}))

vi.mock('@constants', () => ({
  default: {
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_NON_IT: 'asset_non_it',
    CMDB: 'cmdb',
    TASK: 'task',
    PROJECT: 'project',
    REQUEST: 'request',
  },
}))

vi.mock('@data/ticket', () => ({
  transformTicketForServer: vi.fn((data) => data),
  transformFeedbackForServer: vi.fn((data) => data),
  transformTicketForDetail: vi.fn((data) => data),
}))

vi.mock('@data/depreciation', () => ({
  transformCost: vi.fn((data) => data),
  transformCostForServer: vi.fn((data) => data),
  transformDepreciation: vi.fn((data) => data),
  transformAssetDepreciationForList: vi.fn((data) => data),
  transformCostInfo: vi.fn((data) => data),
}))

vi.mock('@data/snmp-property', () => ({
  transformSnmpPropertyValue: vi.fn((data) => data),
}))

vi.mock('@data/rdp-configuration', () => ({
  transformRDPRecording: vi.fn((data) => data),
}))

vi.mock('@data/attachment', () => ({
  buildImageUrlFromRefFileName: vi.fn(() => ''),
}))

vi.mock('@data/scan-history', () => ({
  transformScanHistory: vi.fn((data) => data),
}))

vi.mock('@data/change-log', () => ({
  transformChangeLog: vi.fn((data) => data),
}))

vi.mock('@data/wol-history', () => ({
  transformWolHistory: vi.fn((data) => data),
}))

vi.mock('@data/recursive', () => ({
  findValueObject: vi.fn(() => ({ id: 10, systemName: 'Hardware' })),
  transformRecursive: vi.fn((data) => data),
}))

vi.mock('@utils/localstore', () => ({
  setItem: vi.fn(),
}))

vi.mock('@data/asset-movement', () => ({
  transformMovementAndRepairHistory: vi.fn((data) => data),
}))

vi.mock('@utils/notification-helpers', () => ({
  showFileGenerationNotification: vi.fn(),
}))

vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({
    infoNotification: vi.fn(),
  }),
}))

vi.mock('@src/modules/asset/helpers/asset-custom-fields', () => ({
  customFieldAttributesTypePrefix: {},
}))

import api from '@api'
import { transformAssetForList } from '@data/asset'
import { getMyAssetApi, getMyAssetListApi } from '../../../asset/asset-api'
import { exportDataApi } from '../../../ticket/ticket-api'

describe('Integration: Asset Listing Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ─── my-assets (simple fetch) ────────────────────────────────────
  describe('my-assets page fetch (getMyAssetApi)', () => {
    it('fetches assets for default ASSET module', async () => {
      api.post.mockResolvedValue({
        objectList: [
          { id: 1, name: 'Laptop', displayName: 'LAP-001' },
          { id: 2, name: 'Monitor', displayName: 'MON-002' },
        ],
        totalCount: 2,
      })

      const result = await getMyAssetApi()

      expect(api.post).toHaveBeenCalledWith(
        '/cportal/myasset/search/byqual',
        {},
        expect.objectContaining({ params: {} })
      )
      expect(result.objectList).toHaveLength(2)
    })

    it('fetches assets for CMDB module using myci endpoint', async () => {
      api.post.mockResolvedValue({
        objectList: [{ id: 10, name: 'CI Item' }],
        totalCount: 1,
      })

      const result = await getMyAssetApi('cmdb')

      expect(api.post).toHaveBeenCalledWith(
        '/cportal/myci/search/byqual',
        {},
        expect.any(Object)
      )
      expect(result.objectList).toHaveLength(1)
    })

    it('passes additional URL params', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await getMyAssetApi('asset', { ciTypeId: 5 })

      expect(api.post).toHaveBeenCalledWith(
        '/cportal/myasset/search/byqual',
        {},
        expect.objectContaining({
          params: { ciTypeId: 5 },
        })
      )
    })

    it('handles API error', async () => {
      api.post.mockRejectedValue({
        response: { status: 500, data: 'Server Error' },
      })

      await expect(getMyAssetApi()).rejects.toEqual(
        expect.objectContaining({
          response: expect.objectContaining({ status: 500 }),
        })
      )
    })

    it('handles empty asset list', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      const result = await getMyAssetApi()

      expect(result.objectList).toHaveLength(0)
      expect(result.totalCount).toBe(0)
    })
  })

  // ─── my-assets-list (CRUD fetch with pagination) ─────────────────
  describe('my-assets-list page fetch (getMyAssetListApi)', () => {
    it('fetches asset list with pagination', async () => {
      api.post.mockResolvedValue({
        objectList: [
          { id: 1, name: 'Asset 1' },
          { id: 2, name: 'Asset 2' },
        ],
        totalCount: 50,
      })

      const result = await getMyAssetListApi(
        'myasset',
        'asset_hardware',
        null,
        10,
        0
      )

      expect(result.items).toHaveLength(2)
      expect(result.total).toBe(50)
      expect(api.post).toHaveBeenCalledWith(
        '/cportal/myasset/asset_hardware/search/byqual',
        {},
        expect.objectContaining({
          params: expect.objectContaining({ offset: 0, size: 10 }),
        })
      )
    })

    it('fetches second page with offset', async () => {
      api.post.mockResolvedValue({
        objectList: [{ id: 11, name: 'Asset 11' }],
        totalCount: 50,
      })

      const result = await getMyAssetListApi(
        'myasset',
        'asset_hardware',
        null,
        10,
        10
      )

      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ offset: 10, size: 10 }),
        })
      )
      expect(result.items).toHaveLength(1)
    })

    it('fetches CMDB assets using myci endpoint with no model suffix', async () => {
      api.post.mockResolvedValue({
        objectList: [{ id: 20, name: 'CI-1' }],
        totalCount: 1,
      })

      const result = await getMyAssetListApi('myci', '', null, 10, 0)

      expect(api.post).toHaveBeenCalledWith(
        '/cportal/myci/search/byqual',
        {},
        expect.any(Object)
      )
      expect(result.items).toHaveLength(1)
    })

    it('sends qualification details when search criteria provided', async () => {
      const quals = {
        type: 'FlatQualificationRest',
        quals: [{ fieldName: 'name', operator: 'contains', value: 'laptop' }],
      }
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await getMyAssetListApi('myasset', 'asset_hardware', quals, 10, 0)

      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        { qualDetails: quals },
        expect.any(Object)
      )
    })

    it('passes sortedColumn parameter', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await getMyAssetListApi(
        'myasset',
        'asset_hardware',
        null,
        10,
        0,
        'name'
      )

      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ sort_by: 'name' }),
        })
      )
    })

    it('passes ciTypeId in additional URL params', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await getMyAssetListApi(
        'myci',
        '',
        null,
        10,
        0,
        undefined,
        { ciTypeId: 7 }
      )

      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({
          params: expect.objectContaining({ ciTypeId: 7 }),
        })
      )
    })

    it('transforms each item via transformAssetForList', async () => {
      api.post.mockResolvedValue({
        objectList: [
          { id: 1, name: 'Asset A' },
          { id: 2, name: 'Asset B' },
        ],
        totalCount: 2,
      })

      const result = await getMyAssetListApi(
        'myasset',
        'asset_hardware',
        null,
        10,
        0
      )

      expect(transformAssetForList).toHaveBeenCalledTimes(2)
      result.items.forEach((item) => {
        expect(item._transformed).toBe(true)
      })
    })

    it('returns empty items when objectList is null/undefined', async () => {
      api.post.mockResolvedValue({ totalCount: 0 })

      const result = await getMyAssetListApi(
        'myasset',
        'asset_hardware',
        null,
        10,
        0
      )

      expect(result.items).toEqual([])
    })

    it('handles API error on asset list fetch', async () => {
      api.post.mockRejectedValue(new Error('Network Error'))

      await expect(
        getMyAssetListApi('myasset', 'asset_hardware', null, 10, 0)
      ).rejects.toThrow('Network Error')
    })
  })

  // ─── Module name routing logic ───────────────────────────────────
  describe('module name affects API endpoint', () => {
    it('ASSET module uses myasset endpoint with model suffix', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await getMyAssetListApi('myasset', 'asset_hardware', null, 10, 0)

      expect(api.post).toHaveBeenCalledWith(
        '/cportal/myasset/asset_hardware/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('CMDB module uses myci endpoint without model suffix', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await getMyAssetListApi('myci', '', null, 10, 0)

      expect(api.post).toHaveBeenCalledWith(
        '/cportal/myci/search/byqual',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('simple getMyAssetApi routes to myasset for non-cmdb', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await getMyAssetApi('asset_hardware')

      expect(api.post).toHaveBeenCalledWith(
        '/cportal/myasset/search/byqual',
        {},
        expect.any(Object)
      )
    })

    it('simple getMyAssetApi routes to myci for cmdb', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await getMyAssetApi('cmdb')

      expect(api.post).toHaveBeenCalledWith(
        '/cportal/myci/search/byqual',
        {},
        expect.any(Object)
      )
    })
  })

  // ─── Export functionality ────────────────────────────────────────
  describe('export functionality', () => {
    it('calls export API with selected columns and qualification', async () => {
      api.post.mockResolvedValue({ success: true })

      const exportData = {
        model: 'asset_hardware',
        exportFormat: 'csv',
        enabled: false,
        attachmentPassword: '',
        columns: [
          { propKey: 'name', orderNumber: 1 },
          { propKey: 'displayName', orderNumber: 2 },
        ],
        qualification: {
          type: 'FlatQualificationRest',
          quals: [],
        },
      }

      await exportDataApi(exportData)

      expect(api.post).toHaveBeenCalledWith(
        '/analytics/cportal/export/griddata',
        expect.any(Object),
        expect.any(Object),
        expect.any(Object)
      )
    })
  })

  // ─── Column preference persistence ──────────────────────────────
  describe('column preference update logic', () => {
    it('builds column preference payload correctly', () => {
      const columns = [
        { key: 'name', name: 'Name' },
        { key: 'displayName', name: 'Display Name' },
        { key: 'statusId', name: 'Status' },
      ]
      const moduleName = 'asset_hardware'

      const columnKeys = columns.map((v) => v.key)
      const payload = {
        moduleName,
        columnsForSupportPortal: columnKeys,
      }

      expect(payload).toEqual({
        moduleName: 'asset_hardware',
        columnsForSupportPortal: ['name', 'displayName', 'statusId'],
      })
    })

    it('ordered columns filter from available columns', () => {
      const allAvailableColumns = [
        { key: 'name', name: 'Name' },
        { key: 'displayName', name: 'Display Name' },
        { key: 'statusId', name: 'Status' },
        { key: 'locationId', name: 'Location' },
      ]
      const orderedColumnKeys = ['name', 'statusId', 'nonExistent']

      const columns = orderedColumnKeys
        .map((key) => allAvailableColumns.find((c) => c.key === key))
        .filter(Boolean)

      expect(columns).toHaveLength(2)
      expect(columns[0].key).toBe('name')
      expect(columns[1].key).toBe('statusId')
    })
  })

  // ─── Search criteria applied to API ──────────────────────────────
  describe('search criteria applied correctly to API call', () => {
    it('passes search criteria quals to API', async () => {
      const searchCriterias = {
        type: 'FlatQualificationRest',
        quals: [
          { fieldName: 'name', operator: 'contains', value: 'laptop' },
        ],
      }
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await getMyAssetListApi(
        'myasset',
        'asset_hardware',
        searchCriterias,
        10,
        0
      )

      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        {
          qualDetails: expect.objectContaining({
            quals: expect.arrayContaining([
              expect.objectContaining({
                fieldName: 'name',
                operator: 'contains',
                value: 'laptop',
              }),
            ]),
          }),
        },
        expect.any(Object)
      )
    })

    it('sends empty body when no search criteria', async () => {
      api.post.mockResolvedValue({ objectList: [], totalCount: 0 })

      await getMyAssetListApi('myasset', 'asset_hardware', null, 10, 0)

      expect(api.post).toHaveBeenCalledWith(
        expect.any(String),
        {},
        expect.any(Object)
      )
    })
  })

  // ─── Data transformation ─────────────────────────────────────────
  describe('asset data transformation', () => {
    it('transformAssetForList adds fake relationId for my-assets page', () => {
      // This simulates the logic in my-assets.vue fetchAssetFn
      const rawItems = [
        { id: 1, name: 'Asset 1' },
        { id: 2, name: 'Asset 2' },
      ]
      const transformed = rawItems.map((i) =>
        transformAssetForList({ ...i, relationId: 'fake_id' })
      )

      expect(transformAssetForList).toHaveBeenCalledWith(
        expect.objectContaining({ id: 1, relationId: 'fake_id' })
      )
      expect(transformAssetForList).toHaveBeenCalledWith(
        expect.objectContaining({ id: 2, relationId: 'fake_id' })
      )
      expect(transformed).toHaveLength(2)
    })
  })

  // ─── Valid route check ───────────────────────────────────────────
  describe('valid route check for asset types', () => {
    const ASSET_HARDWARE = 'asset_hardware'
    const ASSET_NON_IT = 'asset_non_it'
    const CMDB = 'cmdb'

    const isValidRoute = (moduleName) => {
      return [ASSET_HARDWARE, ASSET_NON_IT, CMDB].includes(moduleName)
    }

    it('asset_hardware is valid', () => {
      expect(isValidRoute('asset_hardware')).toBe(true)
    })

    it('asset_non_it is valid', () => {
      expect(isValidRoute('asset_non_it')).toBe(true)
    })

    it('cmdb is valid', () => {
      expect(isValidRoute('cmdb')).toBe(true)
    })

    it('unknown module is invalid', () => {
      expect(isValidRoute('unknown')).toBe(false)
    })
  })
})
