import { describe, it, expect, vi, beforeEach } from 'vitest'
import api from '@api'

vi.mock('@/data/business-hour', () => ({
  transformBusinessHourForServer: vi.fn((d) => ({ ...d, _serverTransformed: true })),
  transformBusinessHourForList: vi.fn((d) => ({ ...d, _listTransformed: true })),
  transformBusinessHour: vi.fn((d) => ({ ...d, _detailTransformed: true })),
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key, args) => (args ? `${key}:${JSON.stringify(args)}` : key)),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
}))

import {
  getBusinessHoursApi,
  getBusinessHourApi,
  createBusinessHourApi,
  updateBusinessHourApi,
  deleteBusinessHourApi,
  toggleEnableApi,
} from '../business-hours-api.js'
import {
  transformBusinessHourForServer,
  transformBusinessHourForList,
  transformBusinessHour,
} from '@/data/business-hour'

describe('Business Hours API Layer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  // ── getBusinessHoursApi ──
  describe('getBusinessHoursApi', () => {
    it('GETs /bizHour with notify:false and pagination params', async () => {
      api.get.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getBusinessHoursApi(25, 50)
      expect(api.get).toHaveBeenCalledWith('/bizHour', {
        notify: false,
        params: { offset: 50, size: 25 },
      })
    })

    it('defaults size to 1000 when limit is undefined', async () => {
      api.get.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getBusinessHoursApi(undefined, 0)
      expect(api.get).toHaveBeenCalledWith(
        '/bizHour',
        expect.objectContaining({ params: expect.objectContaining({ size: 1000 }) })
      )
    })

    it('defaults offset to 0 when offset falsy', async () => {
      api.get.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getBusinessHoursApi(10)
      expect(api.get).toHaveBeenCalledWith(
        '/bizHour',
        expect.objectContaining({ params: expect.objectContaining({ offset: 0 }) })
      )
    })

    it('transforms each item via transformBusinessHourForList', async () => {
      api.get.mockResolvedValueOnce({
        objectList: [{ id: 1 }, { id: 2 }],
        totalCount: 2,
      })
      const result = await getBusinessHoursApi(10, 0)
      expect(transformBusinessHourForList).toHaveBeenCalledTimes(2)
      expect(result.items).toHaveLength(2)
      expect(result.items[0]._listTransformed).toBe(true)
      expect(result.total).toBe(2)
    })

    it('returns [] items when objectList is null', async () => {
      api.get.mockResolvedValueOnce({ objectList: null, totalCount: 0 })
      const result = await getBusinessHoursApi(10, 0)
      expect(result.items).toEqual([])
      expect(result.total).toBe(0)
    })
  })

  // ── getBusinessHourApi ──
  describe('getBusinessHourApi', () => {
    it('GETs /bizHour/:id', async () => {
      api.get.mockResolvedValueOnce({ id: 5 })
      await getBusinessHourApi(5)
      expect(api.get).toHaveBeenCalledWith('/bizHour/5')
    })

    it('returns the response transformed via transformBusinessHour', async () => {
      api.get.mockResolvedValueOnce({ id: 5, name: 'IN' })
      const result = await getBusinessHourApi(5)
      expect(transformBusinessHour).toHaveBeenCalledWith({ id: 5, name: 'IN' })
      expect(result._detailTransformed).toBe(true)
    })
  })

  // ── createBusinessHourApi ──
  describe('createBusinessHourApi', () => {
    it('POSTs /bizHour with the server-shaped payload and a success message', async () => {
      api.post.mockResolvedValueOnce({ id: 1 })
      await createBusinessHourApi({ name: 'IN', timezone: 'IST' })
      expect(transformBusinessHourForServer).toHaveBeenCalledWith({
        name: 'IN',
        timezone: 'IST',
      })
      expect(api.post).toHaveBeenCalledWith(
        '/bizHour',
        expect.objectContaining({ _serverTransformed: true }),
        expect.objectContaining({ message: expect.stringContaining('added_successfully') })
      )
    })
  })

  // ── updateBusinessHourApi ──
  describe('updateBusinessHourApi', () => {
    it('PATCHes /bizHour/:id with the server-shaped payload', async () => {
      api.patch.mockResolvedValueOnce({ id: 9 })
      await updateBusinessHourApi({ id: 9, name: 'EU' })
      expect(transformBusinessHourForServer).toHaveBeenCalledWith({
        id: 9,
        name: 'EU',
      })
      expect(api.patch).toHaveBeenCalledWith(
        '/bizHour/9',
        expect.objectContaining({ _serverTransformed: true }),
        expect.objectContaining({ message: expect.stringContaining('updated_successfully') })
      )
    })
  })

  // ── deleteBusinessHourApi ──
  describe('deleteBusinessHourApi', () => {
    it('DELETEs /bizHour/:id with a success message', async () => {
      api.delete.mockResolvedValueOnce({})
      await deleteBusinessHourApi(3)
      expect(api.delete).toHaveBeenCalledWith(
        '/bizHour/3',
        expect.objectContaining({ message: expect.stringContaining('deleted_successfully') })
      )
    })
  })

  // ── toggleEnableApi ──
  describe('toggleEnableApi', () => {
    it('PATCHes /bizHour/:id with the supplied disabled flag', async () => {
      api.patch.mockResolvedValueOnce({ id: 7, disabled: true })
      await toggleEnableApi(7, { disabled: true })
      expect(api.patch).toHaveBeenCalledWith(
        '/bizHour/7',
        { disabled: true },
        expect.objectContaining({ message: expect.stringContaining('updated_successfully') })
      )
    })

    it('transforms response via transformBusinessHourForList', async () => {
      api.patch.mockResolvedValueOnce({ id: 7, disabled: false })
      const result = await toggleEnableApi(7, { disabled: false })
      expect(transformBusinessHourForList).toHaveBeenCalledWith({
        id: 7,
        disabled: false,
      })
      expect(result._listTransformed).toBe(true)
    })
  })
})
