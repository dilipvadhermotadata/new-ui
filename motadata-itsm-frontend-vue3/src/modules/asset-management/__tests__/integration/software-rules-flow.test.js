import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildRelationalQualificationStructure: vi.fn((f, op, v) => ({ field: f, op, value: v })),
  buildNameFilterQuery: vi.fn((n) => ({ name: n })),
}))
vi.mock('@data/asset', () => ({
  transformAssetForList: vi.fn((d) => ({ id: d.id, name: d.name })),
}))
vi.mock('@data/workflow', () => ({
  transformSupportData: vi.fn((d) => d),
}))
vi.mock('@data/prohibited-rule', () => ({
  transformProhibitedRule: vi.fn((d) => ({ id: d.id, name: d.name })),
  transformProhibitedRuleForServer: vi.fn((d) => ({ ...d })),
}))
vi.mock('@data/software-normalization-rule', () => ({
  transformSoftwareNormalizationRule: vi.fn((d) => ({ id: d.id, name: d.name })),
  transformSoftwareNormalizationRuleForServer: vi.fn((d) => ({ ...d })),
  transformSoftwareNormalizationRuleSchedule: vi.fn((d) => ({ ...d })),
  transformSoftwareNormalizationRuleScheduleForServer: vi.fn((d) => ({ ...d })),
}))

import Api from '@api'
import { getMandatoryAssetsApi } from '../../api/mandatory-software-api'
import {
  getProhibitedRulesApi,
  createProhibitedRuleApi,
  updateProhibitedRuleApi,
  deleteProhibitedRuleApi,
  scanExistingSoftwareApi,
  bulkDeleteApi,
  bulkEnableOrDisableApi,
} from '../../api/prohibited-rules-api'
import {
  getSoftwareNormalizationRulesApi,
  createSoftwareNormalizationRuleApi,
  updateSoftwareNormalizationRuleApi,
  deleteSoftwareNormalizationRuleApi,
} from '../../api/software-normalization-rule-api'

describe('Software Rules Flow', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  describe('Mandatory Software flow', () => {
    it('lists mandatory assets for the asset module', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 1, name: 'Chrome' }], totalCount: 1 })
      const result = await getMandatoryAssetsApi('asset', undefined, 10, 0)
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(1)
      expect(Api.post).toHaveBeenCalledWith('/asset/mandatory', {}, expect.any(Object))
    })

    it('passes qualifications when supplied', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getMandatoryAssetsApi('asset', { quals: [] }, 10, 0)
      expect(Api.post).toHaveBeenCalledWith(
        '/asset/mandatory',
        { qualDetails: { quals: [] } },
        expect.any(Object)
      )
    })
  })

  describe('Prohibited Software Rules flow', () => {
    it('lists prohibited software rules', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1, name: 'Piracy App' }],
        totalCount: 1,
      })
      const result = await getProhibitedRulesApi({}, 10, 0)
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(1)
    })

    it('creates a prohibited software rule', async () => {
      Api.post.mockResolvedValueOnce({ id: 5, name: 'BitTorrent' })
      const result = await createProhibitedRuleApi({ name: 'BitTorrent' })
      expect(result).toHaveProperty('id', 5)
      expect(Api.post).toHaveBeenCalledWith(
        '/asset/prohibitedRule',
        { name: 'BitTorrent' },
        expect.any(Object)
      )
    })

    it('updates a prohibited software rule', async () => {
      Api.patch.mockResolvedValueOnce({ id: 5, name: 'Updated' })
      const result = await updateProhibitedRuleApi({ id: 5, name: 'Updated' })
      expect(result).toHaveProperty('id', 5)
      expect(Api.patch).toHaveBeenCalledWith(
        '/asset/prohibitedRule/5',
        { id: 5, name: 'Updated' },
        expect.any(Object)
      )
    })

    it('toggles a prohibited rule enabled/disabled in bulk', async () => {
      Api.patch.mockResolvedValueOnce({})
      await bulkEnableOrDisableApi([2, 3], true)
      expect(Api.patch).toHaveBeenCalledWith(
        '/asset/bulk/update/prohibitedrule',
        { objectIds: [2, 3], updateMap: { disabled: true } },
        expect.any(Object)
      )
    })

    it('runs the prohibited rule scan now', async () => {
      Api.get.mockResolvedValueOnce({})
      await scanExistingSoftwareApi()
      expect(Api.get).toHaveBeenCalledWith(
        '/asset/prohibitedRule/runnow',
        expect.objectContaining({ notify: true })
      )
    })

    it('deletes a prohibited software rule by id', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteProhibitedRuleApi(6)
      expect(Api.delete).toHaveBeenCalledWith(
        '/asset/prohibitedRule/6',
        expect.any(Object)
      )
    })

    it('bulk deletes prohibited rules', async () => {
      Api.delete.mockResolvedValueOnce({})
      await bulkDeleteApi([1, 2, 3])
      expect(Api.delete).toHaveBeenCalledWith(
        '/asset/bulk/delete/prohibitedrule',
        expect.objectContaining({ data: { objectIds: [1, 2, 3] } })
      )
    })
  })

  describe('Software Normalization Rules flow', () => {
    it('lists normalization rules', async () => {
      Api.post.mockResolvedValueOnce({
        objectList: [{ id: 1, name: 'Adobe Suite Rule' }],
        totalCount: 1,
      })
      const result = await getSoftwareNormalizationRulesApi({}, undefined, 10, 0)
      expect(result.items).toHaveLength(1)
    })

    it('creates a normalization rule', async () => {
      Api.post.mockResolvedValueOnce({ id: 8, name: 'Microsoft Rule' })
      const result = await createSoftwareNormalizationRuleApi({
        name: 'Microsoft Rule',
        type: 'field_assignment',
      })
      expect(result).toHaveProperty('id', 8)
    })

    it('updates a normalization rule', async () => {
      Api.patch.mockResolvedValueOnce({ id: 8, name: 'Updated' })
      const result = await updateSoftwareNormalizationRuleApi({ id: 8, name: 'Updated' })
      expect(result).toHaveProperty('id', 8)
    })

    it('deletes a normalization rule by id', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deleteSoftwareNormalizationRuleApi(9)
      expect(Api.delete).toHaveBeenCalledWith(
        '/asset/softwareNormalization/9',
        expect.any(Object)
      )
    })
  })
})
