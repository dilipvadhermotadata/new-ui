import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@api', () => ({
  default: { get: vi.fn(), post: vi.fn() },
}))
vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((quals) => ({ type: 'Flat', quals })),
  buildRelationalQualificationStructure: vi.fn((field, op, values, dataType, source) => ({
    type: 'Relational',
    field,
    op,
    values,
    dataType,
    source,
  })),
}))

const { fileSaverSaveAs } = vi.hoisted(() => ({ fileSaverSaveAs: vi.fn() }))
vi.mock('file-saver', () => ({ default: { saveAs: fileSaverSaveAs }, saveAs: fileSaverSaveAs }))

import api from '@api'
import {
  buildFlatQualificationStructure,
  buildRelationalQualificationStructure,
} from '@data/qualification'
import { getDownloadHistoryAPi, reDownloadApi, cancelDownloadApi } from '../downloads-api.js'

vi.mock('@/utils/auth', () => ({ isPortalLogin: vi.fn(() => false) }))

describe('downloads-api', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('getDownloadHistoryAPi', () => {
    it('POSTs /downloadhistory/search/byqual with empty quals when no filters/criteria', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      const result = await getDownloadHistoryAPi({}, undefined, undefined, undefined)
      expect(api.post).toHaveBeenCalledWith(
        '/downloadhistory/search/byqual',
        { qualDetails: undefined },
        expect.objectContaining({
          params: expect.objectContaining({
            offset: 0,
            size: 20,
            sort_by: 'createdTime',
          }),
          notify: false,
        })
      )
      expect(result).toEqual({ items: [], total: 0 })
    })

    it('builds qualifications from filters.createdById', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDownloadHistoryAPi({ createdById: 5 }, undefined, 50, 10)
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'createdById',
        'in',
        [5],
        'long',
        'db'
      )
      expect(buildFlatQualificationStructure).toHaveBeenCalled()
    })

    it('builds a date-range qualification from filters.fromDate + filters.toDate', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDownloadHistoryAPi({ fromDate: 1000, toDate: 2000 })
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'triggeredTime',
        'between',
        [1000, 2000],
        'long',
        'db'
      )
    })

    it('does NOT add a date qualification when only fromDate is set', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      buildRelationalQualificationStructure.mockClear()
      await getDownloadHistoryAPi({ fromDate: 1000 })
      const calls = buildRelationalQualificationStructure.mock.calls
      const triggeredTimeCall = calls.find((c) => c[0] === 'triggeredTime')
      expect(triggeredTimeCall).toBeUndefined()
    })

    it('merges searchCriteria.quals with filter-derived qualifications', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      buildFlatQualificationStructure.mockClear()
      await getDownloadHistoryAPi({ createdById: 5 }, { quals: [{ existing: true }] }, 50, 0)
      const flatArgs = buildFlatQualificationStructure.mock.calls[0][0]
      expect(flatArgs).toEqual([
        { existing: true },
        expect.objectContaining({ field: 'createdById' }),
      ])
    })

    it('passes through limit/offset (size/offset) to params', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDownloadHistoryAPi({}, undefined, 100, 50)
      const [, , opts] = api.post.mock.calls[0]
      expect(opts.params.size).toBe(100)
      expect(opts.params.offset).toBe(50)
    })

    it('defaults size to 20 when limit is undefined', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getDownloadHistoryAPi({}, undefined, undefined, undefined)
      const [, , opts] = api.post.mock.calls[0]
      expect(opts.params.size).toBe(20)
    })

    it('returns items and total from objectList/totalCount', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1 }, { id: 2 }],
        totalCount: 2,
      })
      const result = await getDownloadHistoryAPi({})
      expect(result).toEqual({ items: [{ id: 1 }, { id: 2 }], total: 2 })
    })

    it('returns empty items when objectList missing', async () => {
      api.post.mockResolvedValueOnce({ totalCount: 0 })
      const result = await getDownloadHistoryAPi({})
      expect(result.items).toEqual([])
    })
  })

  describe('reDownloadApi', () => {
    it('GETs /analytics/downloadhistory/redownload/{id} when downloadSource is analytics', async () => {
      const blob = new Blob(['x'])
      api.get.mockResolvedValueOnce({ data: blob, fileName: 'report.csv' })
      await reDownloadApi(42, 'analytics')
      expect(api.get).toHaveBeenCalledWith(
        '/analytics/downloadhistory/redownload/42',
        expect.objectContaining({
          responseType: 'blob',
          notify: false,
          isResponseHeader: true,
          timeout: 0,
        })
      )
      expect(fileSaverSaveAs).toHaveBeenCalledWith(blob, 'report.csv')
    })

    it('GETs the plain /downloadhistory/redownload/{id} for non-analytics sources (e.g. patch)', async () => {
      const blob = new Blob(['x'])
      api.get.mockResolvedValueOnce({ data: blob, fileName: 'patches.csv' })
      await reDownloadApi(99, 'patch')
      expect(api.get).toHaveBeenCalledWith(
        '/downloadhistory/redownload/99',
        expect.objectContaining({
          responseType: 'blob',
          notify: false,
          isResponseHeader: true,
          timeout: 0,
        })
      )
    })

    it('defaults to /downloadhistory/redownload/{id} when downloadSource is not given', async () => {
      const blob = new Blob(['x'])
      api.get.mockResolvedValueOnce({ data: blob, fileName: 'report.csv' })
      await reDownloadApi(7)
      expect(api.get).toHaveBeenCalledWith('/downloadhistory/redownload/7', expect.any(Object))
    })
  })

  describe('cancelDownloadApi', () => {
    it('POSTs /analytics/downloadhistory/cancel/{id} when downloadSource is analytics', () => {
      api.post.mockResolvedValueOnce(undefined)
      cancelDownloadApi(7, 'analytics')
      expect(api.post).toHaveBeenCalledWith('/analytics/downloadhistory/cancel/7', { notify: true })
    })

    // NOTE: non-analytics sources route through the plain /downloadhistory/cancel
    // path (patch cancel requests are served outside the analytics service);
    // only the analytics source uses the /analytics-prefixed URL.
    it('POSTs the plain /downloadhistory/cancel/{id} for non-analytics sources (e.g. patch)', () => {
      api.post.mockResolvedValueOnce(undefined)
      cancelDownloadApi(7, 'patch')
      expect(api.post).toHaveBeenCalledWith('/downloadhistory/cancel/7', { notify: true })
    })

    it('defaults to /downloadhistory/cancel/{id} when downloadSource is not given', () => {
      api.post.mockResolvedValueOnce(undefined)
      cancelDownloadApi(7)
      expect(api.post).toHaveBeenCalledWith('/downloadhistory/cancel/7', { notify: true })
    })
  })
})
