/**
 * Test type: Unit
 * Covers: all 6 exports + 4 internal transformers via behavior — sms config
 * disabled-only fast path, qual builder branches, notification list/server/single
 * transformers, GroupBy of supportedData via TransformKeyword.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import api from '@/api'

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key, args) => `${key}:${JSON.stringify(args)}`),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'gen-id'),
}))

vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((quals) => ({ flat: quals })),
  buildNameFilterQuery: vi.fn((value) => ({ kind: 'name', value })),
  buildRelationalQualificationStructure: vi.fn(
    (field, op, values, type, source) => ({ kind: 'rel', field, op, values, type, source })
  ),
}))

vi.mock('@/state/keyword/api', () => ({
  TransformKeyword: vi.fn((kw) => ({ ...kw, group: kw.group || 'default' })),
}))

import {
  getSmsConfigApi,
  updateSmsConfigApi,
  getNotificationsApi,
  updateNotificationApi,
  getNotificationApi,
  toggleEnableApi,
} from '../event-notifications-api.js'
import {
  buildNameFilterQuery,
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'
import { TransformKeyword } from '@/state/keyword/api'

describe('event-notifications API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getSmsConfigApi', () => {
    it('GETs /smsconfig and transforms response (groups supportedData by group, flips disable→enable)', async () => {
      api.get.mockResolvedValueOnce({
        apiUrl: 'https://sms.example.com',
        httpMethod: 'post',
        secureApi: true,
        userName: 'u',
        password: 'p',
        disable: false,
        requestBody: 'body',
        supportedData: [
          { group: 'a', keyword: '{#k1#}' },
          { group: 'b', keyword: '{#k2#}' },
        ],
        contentTypeData: ['application/json', 'application/xml'],
        contentType: 'application/json',
        unicodeMessageSupported: true,
        httpHeaders: [{ key: 'h1', value: 'v1' }],
        httpParameters: [{ key: 'p1', value: 'pv1' }],
      })

      const res = await getSmsConfigApi()

      expect(api.get).toHaveBeenCalledWith('/smsconfig')
      expect(res.enable).toBe(true)
      expect(res.contentTypeData).toEqual([
        { text: 'application/json', key: 'application/json' },
        { text: 'application/xml', key: 'application/xml' },
      ])
      expect(res.supportedData).toEqual({
        a: [expect.objectContaining({ keyword: '{#k1#}' })],
        b: [expect.objectContaining({ keyword: '{#k2#}' })],
      })
      expect(res.httpHeaders[0]).toMatchObject({ key: 'h1', guid: 'gen-id' })
      expect(res.httpParameters[0]).toMatchObject({ key: 'p1', guid: 'gen-id' })
      expect(TransformKeyword).toHaveBeenCalledTimes(2)
    })

    it('returns empty contentTypeData when input is empty array', async () => {
      api.get.mockResolvedValueOnce({
        contentTypeData: [],
        supportedData: [],
        httpHeaders: undefined,
        httpParameters: undefined,
      })
      const res = await getSmsConfigApi()
      expect(res.contentTypeData).toEqual([])
      expect(res.httpHeaders).toEqual([])
      expect(res.httpParameters).toEqual([])
    })
  })

  describe('updateSmsConfigApi', () => {
    it('takes the disabled-only fast path when enable=false', async () => {
      api.patch.mockResolvedValueOnce({
        contentTypeData: [],
        supportedData: [],
        httpHeaders: [],
        httpParameters: [],
      })
      await updateSmsConfigApi({ enable: false, apiUrl: 'should-be-ignored' })

      expect(api.patch).toHaveBeenCalledWith(
        '/smsconfig',
        { disable: true },
        expect.objectContaining({ message: expect.stringContaining('updated_successfully') })
      )
    })

    it('serializes the full payload when enable=true (filters httpHeaders/Parameters to {key, value})', async () => {
      api.patch.mockResolvedValueOnce({
        contentTypeData: [],
        supportedData: [],
        httpHeaders: [],
        httpParameters: [],
      })
      await updateSmsConfigApi({
        enable: true,
        apiUrl: 'https://sms.example.com',
        httpMethod: 'post',
        secureApi: true,
        userName: 'u',
        password: 'p',
        requestBody: 'body',
        contentType: 'application/json',
        unicodeMessageSupported: false,
        httpHeaders: [{ key: 'h1', value: 'v1', guid: 'should-strip' }],
        httpParameters: [{ key: 'p1', value: 'pv1', guid: 'should-strip' }],
      })

      const payload = api.patch.mock.calls[0][1]
      expect(payload).toEqual({
        apiUrl: 'https://sms.example.com',
        httpMethod: 'post',
        secureApi: true,
        userName: 'u',
        password: 'p',
        disable: false,
        requestBody: 'body',
        contentType: 'application/json',
        unicodeMessageSupported: false,
        httpHeaders: [{ key: 'h1', value: 'v1' }],
        httpParameters: [{ key: 'p1', value: 'pv1' }],
      })
    })

    it('handles missing httpHeaders and httpParameters arrays', async () => {
      api.patch.mockResolvedValueOnce({
        contentTypeData: [],
        supportedData: [],
        httpHeaders: [],
        httpParameters: [],
      })
      await updateSmsConfigApi({ enable: true, apiUrl: 'x' })
      const payload = api.patch.mock.calls[0][1]
      expect(payload.httpHeaders).toEqual([])
      expect(payload.httpParameters).toEqual([])
    })
  })

  describe('getNotificationsApi', () => {
    it('POSTs to <module>/smsNotification/search/byqual with default offset/size', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await getNotificationsApi({ moduleName: 'request' })
      expect(api.post).toHaveBeenCalledWith(
        'request/smsNotification/search/byqual',
        expect.objectContaining({ qualDetails: expect.any(Object) }),
        { params: { offset: 0, size: 1000 }, notify: false }
      )
    })

    it('builds qualDetails with name when provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await getNotificationsApi({ moduleName: 'request', name: 'foo' })
      expect(buildNameFilterQuery).toHaveBeenCalledWith('foo')
    })

    it('builds disabled=false qual when filterType="enabled"', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await getNotificationsApi({ moduleName: 'request', filterType: 'enabled' })
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'disabled', 'equal', false, 'boolean', 'db'
      )
    })

    it('builds disabled=true qual when filterType is anything else', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await getNotificationsApi({ moduleName: 'request', filterType: 'disabled' })
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'disabled', 'equal', true, 'boolean', 'db'
      )
    })

    it('passes through limit and offset', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await getNotificationsApi({ moduleName: 'request' }, 25, 50)
      const opts = api.post.mock.calls[0][2]
      expect(opts.params).toEqual({ offset: 50, size: 25 })
    })

    it('returns transformed list items with refModel → moduleName + disabled flip', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [
          {
            id: 1,
            refModel: 'request',
            name: 'X',
            disabled: false,
            recepientEmails: [],
            technicianIds: [],
            notifyDays: 0,
          },
        ],
        totalCount: 1,
      })
      const res = await getNotificationsApi({ moduleName: 'request' })
      expect(res.items[0]).toEqual({
        id: 1,
        moduleName: 'request',
        name: 'X',
        enabled: true,
        recepientEmails: [],
        technicianIds: [],
        notifyDays: 0,
      })
      expect(res.total).toBe(1)
    })

    it('returns empty items when objectList is missing', async () => {
      api.post.mockResolvedValueOnce({})
      const res = await getNotificationsApi({ moduleName: 'request' })
      expect(res.items).toEqual([])
    })
  })

  describe('updateNotificationApi', () => {
    it('PATCHes <module>/smsNotification/:id with server-shaped payload (disabled flip)', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateNotificationApi({
        id: 7,
        moduleName: 'request',
        name: 'X',
        content: 'body',
        enabled: true,
        recepientEmails: [],
        technicianIds: [],
        notifyDays: 0,
      })

      expect(api.patch).toHaveBeenCalledWith(
        'request/smsNotification/7',
        expect.objectContaining({
          id: 7,
          name: 'X',
          content: 'body',
          disabled: false,
        }),
        expect.objectContaining({ message: expect.stringContaining('updated_successfully') })
      )
    })
  })

  describe('getNotificationApi', () => {
    it('GETs <module>/smsNotification/:id and transforms response (refModel → moduleName)', async () => {
      api.get.mockResolvedValueOnce({
        id: 5,
        refModel: 'request',
        content: 'body',
        disabled: true,
        name: 'N',
        recepientEmails: ['a@x.com'],
        technicianIds: [1],
        notifyDays: 7,
      })
      const res = await getNotificationApi('request', 5)
      expect(api.get).toHaveBeenCalledWith('request/smsNotification/5')
      expect(res).toEqual({
        id: 5,
        moduleName: 'request',
        content: 'body',
        enabled: false,
        name: 'N',
        recepientEmails: ['a@x.com'],
        technicianIds: [1],
        notifyDays: 7,
      })
    })
  })

  describe('toggleEnableApi', () => {
    it('PATCHes <module>/smsNotification/:id with raw data and transforms response for list', async () => {
      api.patch.mockResolvedValueOnce({
        id: 9,
        refModel: 'request',
        name: 'X',
        disabled: true,
      })
      const res = await toggleEnableApi('request', 9, { disabled: true })

      expect(api.patch).toHaveBeenCalledWith(
        'request/smsNotification/9',
        { disabled: true },
        expect.objectContaining({ message: expect.stringContaining('updated_successfully') })
      )
      expect(res).toMatchObject({
        id: 9,
        moduleName: 'request',
        name: 'X',
        enabled: false,
      })
    })
  })
})
