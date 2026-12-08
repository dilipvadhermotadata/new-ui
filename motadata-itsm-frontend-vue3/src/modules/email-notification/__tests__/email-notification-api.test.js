/**
 * Test type: Unit
 * Covers: all 13 exports + transformAvailablePermissions — qual builder branches,
 * ASSET_UPDATE → ASSET coercion, payload transformers (server + list), notification
 * configurable-keyword roundtrip.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import api from '@/api'

vi.mock('@/utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key, args) => `${key}:${JSON.stringify(args)}`),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@/data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((quals) => ({ flat: quals })),
  buildNameFilterQuery: vi.fn((value) => ({ kind: 'name', value })),
  buildRelationalQualificationStructure: vi.fn(
    (field, op, values, type, source) => ({ kind: 'rel', field, op, values, type, source })
  ),
}))

vi.mock('@/data/recursive', () => ({
  transformRecursive: vi.fn((items, fn) => items.map(fn)),
}))

vi.mock('@/utils/id', () => ({
  generateId: vi.fn(() => 'gen-id'),
}))

import {
  transformAvailablePermissions,
  getNotificationsApi,
  createServiceCatalogEmailNotificationApi,
  updateNotificationApi,
  getNotificationApi,
  toggleEnableApi,
  deleteNotificationApi,
  getHardwareChangeConfigurationApi,
  getHardwareChangeSupportedDataApi,
  updateHardwareChangeConfigurationApi,
  getUSBDetectionConfigurationApi,
  getUSBDetectionSupportedDataApi,
  updateUSBDetectionConfigurationApi,
  getEmailSettingsApi,
  updategetEmailSettingsApiApi,
  getServiceCatalogEmailNotificationApi,
} from '../email-notification-api.js'
import {
  buildNameFilterQuery,
  buildRelationalQualificationStructure,
  buildFlatQualificationStructure,
} from '@/data/qualification'
import { transformRecursive } from '@/data/recursive'

describe('email-notification API', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('transformAvailablePermissions', () => {
    it('runs transformRecursive per module key with childPermissions key', () => {
      const result = transformAvailablePermissions({
        asset: [{ name: 'A', permission: 'a' }],
        ci: [{ name: 'C', permission: 'c' }],
      })
      expect(transformRecursive).toHaveBeenCalledTimes(2)
      // Call should pass items, transformer fn, and 'childPermissions' as the recursion key
      expect(transformRecursive.mock.calls[0][2]).toBe('childPermissions')
      expect(result).toHaveProperty('asset')
      expect(result).toHaveProperty('ci')
    })

    it('maps permission objects to {name, permissionKey, expanded}', () => {
      transformAvailablePermissions({
        asset: [{ name: 'Read', permission: 'read.asset' }],
      })
      const transformer = transformRecursive.mock.calls[0][1]
      expect(transformer({ name: 'Read', permission: 'read.asset' })).toEqual({
        name: 'Read',
        permissionKey: 'read.asset',
        expanded: true,
      })
    })
  })

  describe('getNotificationsApi', () => {
    it('POSTs to <module>/emailNotification/search/byqual with default offset/size', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await getNotificationsApi({ moduleName: 'request' })
      expect(api.post).toHaveBeenCalledWith(
        'request/emailNotification/search/byqual',
        expect.objectContaining({ qualDetails: expect.any(Object) }),
        { params: { offset: 0, size: 1000 }, notify: false }
      )
    })

    it('coerces ASSET_UPDATE moduleName to ASSET', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await getNotificationsApi({ moduleName: 'asset_update' })
      expect(api.post.mock.calls[0][0]).toBe('asset/emailNotification/search/byqual')
    })

    it('appends parentId segment when provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await getNotificationsApi({ moduleName: 'request', parentId: 7 })
      expect(api.post.mock.calls[0][0]).toBe('request/7/emailNotification/search/byqual')
    })

    it('builds qualDetails with name when provided', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await getNotificationsApi({ moduleName: 'request', name: 'foo' })
      expect(buildNameFilterQuery).toHaveBeenCalledWith('foo')
    })

    it('builds qualDetails with not_in id when excludedIds is non-empty', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await getNotificationsApi({ moduleName: 'request', excludedIds: [1, 2] })
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'id',
        'not_in',
        [1, 2],
        'long',
        'db'
      )
    })

    it('builds qualDetails with disabled=false when filterType="enabled"', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await getNotificationsApi({ moduleName: 'request', filterType: 'enabled' })
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'disabled',
        'equal',
        false,
        'boolean',
        'db'
      )
    })

    it('builds qualDetails with disabled=true when filterType is anything-else', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await getNotificationsApi({ moduleName: 'request', filterType: 'disabled' })
      expect(buildRelationalQualificationStructure).toHaveBeenCalledWith(
        'disabled',
        'equal',
        true,
        'boolean',
        'db'
      )
    })

    it('skips excludedIds qualification when array is empty', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await getNotificationsApi({ moduleName: 'request', excludedIds: [] })
      expect(buildRelationalQualificationStructure).not.toHaveBeenCalledWith(
        'id',
        'not_in',
        expect.anything(),
        expect.anything(),
        expect.anything()
      )
    })

    it('passes additionalParams in query', async () => {
      api.post.mockResolvedValueOnce({ objectList: [] })
      await getNotificationsApi({ moduleName: 'request' }, 25, 50, { sortBy: 'name' })
      const opts = api.post.mock.calls[0][2]
      expect(opts.params).toEqual({ offset: 50, size: 25, sortBy: 'name' })
    })

    it('returns transformed list items with parentId mapping', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [
          { id: 1, refId: 9, refModel: 'request', name: 'X', emailTemplateContent: 'c', subject: 's', disabled: false },
        ],
        totalCount: 1,
      })
      const res = await getNotificationsApi({ moduleName: 'request' })
      expect(res.items[0]).toMatchObject({
        id: 1,
        parentId: 9,
        moduleName: 'request',
        name: 'X',
        enabled: true,
      })
      expect(res.total).toBe(1)
    })

    it('returns empty items when objectList is missing', async () => {
      api.post.mockResolvedValueOnce({})
      const res = await getNotificationsApi({ moduleName: 'request' })
      expect(res.items).toEqual([])
    })
  })

  describe('createServiceCatalogEmailNotificationApi', () => {
    it('POSTs to servicecatelog/emailNotification with success message', async () => {
      api.post.mockResolvedValueOnce({})
      await createServiceCatalogEmailNotificationApi({ name: 'X' })
      expect(api.post).toHaveBeenCalledWith(
        'servicecatelog/emailNotification',
        { name: 'X' },
        expect.objectContaining({ message: expect.stringContaining('added_successfully') })
      )
    })
  })

  describe('updateNotificationApi', () => {
    it('PATCHes <module>/emailNotification/:id with server-shaped payload', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateNotificationApi({
        id: 7,
        moduleName: 'request',
        name: 'X',
        content: '<p>hi</p>',
        subject: 'hello',
        enabled: false,
        configurableKeywordListEmail: [{ keyword: 'k', fields: ['a'] }],
      })
      const payload = api.patch.mock.calls[0][1]
      expect(api.patch.mock.calls[0][0]).toBe('request/emailNotification/7')
      expect(payload.disabled).toBe(true)
      expect(payload.emailTemplateContent).toBe('<p>hi</p>')
      expect(payload.configurableKeywordForEmail).toEqual({ k: ['a'] })
    })

    it('returns empty configurableKeywordForEmail object for empty arrays', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateNotificationApi({ id: 1, moduleName: 'request', enabled: true })
      const payload = api.patch.mock.calls[0][1]
      expect(payload.configurableKeywordForEmail).toEqual({})
      expect(payload.configurableKeywordForTeams).toEqual({})
      expect(payload.configurableKeywordForGoogleChat).toEqual({})
    })

    it('passes notifyReminderDays only when present in input', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateNotificationApi({
        id: 1,
        moduleName: 'request',
        notifyReminderDays: 5,
      })
      expect(api.patch.mock.calls[0][1]).toHaveProperty('notifyReminderDays', 5)

      vi.clearAllMocks()
      api.patch.mockResolvedValueOnce({})
      await updateNotificationApi({ id: 1, moduleName: 'request' })
      expect(api.patch.mock.calls[0][1]).not.toHaveProperty('notifyReminderDays')
    })

    it('includes whatsAppTemplateName in server payload when present in input', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateNotificationApi({
        id: 1,
        moduleName: 'request',
        whatsAppTemplateName: 'promo-v2',
      })
      expect(api.patch.mock.calls[0][1]).toHaveProperty('whatsAppTemplateName', 'promo-v2')
    })

    it('omits whatsAppTemplateName from server payload when absent in input', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateNotificationApi({ id: 1, moduleName: 'request' })
      expect(api.patch.mock.calls[0][1]).not.toHaveProperty('whatsAppTemplateName')
    })
  })

  describe('getNotificationApi', () => {
    it('GETs <module>/emailNotification/:id and returns transformed', async () => {
      api.get.mockResolvedValueOnce({
        id: 1,
        refModel: 'request',
        name: 'X',
        emailTemplateContent: 'c',
        subject: 's',
        disabled: false,
        configurableKeywordForEmail: { k: ['a'] },
      })
      const res = await getNotificationApi('request', 1)
      expect(api.get).toHaveBeenCalledWith('request/emailNotification/1')
      expect(res).toMatchObject({
        id: 1,
        moduleName: 'request',
        content: 'c',
        enabled: true,
      })
      expect(res.configurableKeywordListEmail).toEqual([
        expect.objectContaining({ keyword: 'k', fields: ['a'] }),
      ])
    })

    it('coerces ASSET_UPDATE → ASSET in URL', async () => {
      api.get.mockResolvedValueOnce({})
      await getNotificationApi('asset_update', 1)
      expect(api.get).toHaveBeenCalledWith('asset/emailNotification/1')
    })

    it('preserves notifyReminderDays only when present in response', async () => {
      api.get.mockResolvedValueOnce({ id: 1, refModel: 'r', notifyReminderDays: 3 })
      const r1 = await getNotificationApi('r', 1)
      expect(r1.notifyReminderDays).toBe(3)

      api.get.mockResolvedValueOnce({ id: 2, refModel: 'r' })
      const r2 = await getNotificationApi('r', 2)
      expect(r2).not.toHaveProperty('notifyReminderDays')
    })

    it('includes whatsAppTemplateName in result when present in response', async () => {
      api.get.mockResolvedValueOnce({ id: 1, refModel: 'request', whatsAppTemplateName: 'promo' })
      const res = await getNotificationApi('request', 1)
      expect(res.whatsAppTemplateName).toBe('promo')
    })

    it('omits whatsAppTemplateName from result when absent in response', async () => {
      api.get.mockResolvedValueOnce({ id: 1, refModel: 'request' })
      const res = await getNotificationApi('request', 1)
      expect(res).not.toHaveProperty('whatsAppTemplateName')
    })
  })

  describe('toggleEnableApi', () => {
    it('PATCHes with disabled message when data.disabled=true', async () => {
      api.patch.mockResolvedValueOnce({ id: 1, disabled: true })
      await toggleEnableApi('request', 1, { disabled: true })
      expect(api.patch).toHaveBeenCalledWith(
        'request/emailNotification/1',
        { disabled: true },
        expect.objectContaining({ message: expect.stringContaining('event_notification_disabled') })
      )
    })

    it('PATCHes with enabled message when data.disabled=false', async () => {
      api.patch.mockResolvedValueOnce({ id: 1, disabled: false })
      await toggleEnableApi('request', 1, { disabled: false })
      expect(api.patch.mock.calls[0][2].message).toContain('event_notification_enabled')
    })
  })

  describe('deleteNotificationApi', () => {
    it('DELETEs <module>/workflow/:id with success message', async () => {
      api.delete.mockResolvedValueOnce(undefined)
      await deleteNotificationApi('request', 5)
      expect(api.delete).toHaveBeenCalledWith(
        'request/workflow/5',
        expect.objectContaining({ message: expect.stringContaining('deleted_successfully') })
      )
    })
  })

  describe('hardware change configuration APIs', () => {
    it('GETs /asset/notification', async () => {
      api.get.mockResolvedValueOnce({})
      await getHardwareChangeConfigurationApi()
      expect(api.get).toHaveBeenCalledWith('/asset/notification')
    })

    it('GETs supporteddata + transforms via transformAvailablePermissions', async () => {
      api.get.mockResolvedValueOnce({ asset: [{ name: 'X', permission: 'p' }] })
      await getHardwareChangeSupportedDataApi()
      expect(api.get).toHaveBeenCalledWith('/asset/notification/supporteddata')
      expect(transformRecursive).toHaveBeenCalled()
    })

    it('PATCHes /asset/notification/:id with success message', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateHardwareChangeConfigurationApi({ x: 1 }, 7)
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/notification/7',
        { x: 1 },
        expect.objectContaining({ message: expect.stringContaining('updated_successfully') })
      )
    })
  })

  describe('USB detection APIs', () => {
    it('GETs /asset/usbeventnotification', async () => {
      api.get.mockResolvedValueOnce({})
      await getUSBDetectionConfigurationApi()
      expect(api.get).toHaveBeenCalledWith('/asset/usbeventnotification')
    })

    it('GETs supporteddata', async () => {
      api.get.mockResolvedValueOnce({})
      await getUSBDetectionSupportedDataApi()
      expect(api.get).toHaveBeenCalledWith('/asset/usbeventnotification/supporteddata')
    })

    it('PATCHes /asset/usbeventnotification', async () => {
      api.patch.mockResolvedValueOnce({})
      await updateUSBDetectionConfigurationApi({ x: 1 })
      expect(api.patch).toHaveBeenCalledWith(
        '/asset/usbeventnotification',
        { x: 1 },
        expect.objectContaining({ message: expect.stringContaining('updated_successfully') })
      )
    })
  })

  describe('email settings APIs', () => {
    it('GETs and returns {id, header, footer}', async () => {
      api.get.mockResolvedValueOnce({ id: 1, header: 'h', footer: 'f', extra: 'ignored' })
      const res = await getEmailSettingsApi()
      expect(res).toEqual({ id: 1, header: 'h', footer: 'f' })
    })

    it('PATCHes with success message and returns transformed payload', async () => {
      api.patch.mockResolvedValueOnce({ id: 1, header: 'h', footer: 'f' })
      const res = await updategetEmailSettingsApiApi({ header: 'h', footer: 'f' })
      expect(api.patch).toHaveBeenCalledWith(
        '/eventnotification/notificationsetting',
        { header: 'h', footer: 'f' },
        expect.objectContaining({ message: expect.stringContaining('updated_successfully') })
      )
      expect(res).toEqual({ id: 1, header: 'h', footer: 'f' })
    })
  })

  describe('getServiceCatalogEmailNotificationApi', () => {
    it('POSTs to servicecatalog/:id/emailNotification with ref_model query', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getServiceCatalogEmailNotificationApi('request', 9, 25, 50)
      expect(api.post).toHaveBeenCalledWith(
        'servicecatalog/9/emailNotification',
        {},
        expect.objectContaining({
          params: { ref_model: 'request', size: 25, offset: 50 },
          notify: false,
        })
      )
    })

    it('falls back to defaults when pageSize/offset missing', async () => {
      api.post.mockResolvedValueOnce({ objectList: [], totalCount: 0 })
      await getServiceCatalogEmailNotificationApi('request', 9)
      expect(api.post.mock.calls[0][2].params.size).toBe(1000)
      expect(api.post.mock.calls[0][2].params.offset).toBe(0)
    })

    it('transforms items via transformNotificationForList', async () => {
      api.post.mockResolvedValueOnce({
        objectList: [{ id: 1, refModel: 'request', name: 'X' }],
        totalCount: 1,
      })
      const res = await getServiceCatalogEmailNotificationApi('request', 9)
      expect(res.items[0]).toMatchObject({ id: 1, moduleName: 'request', name: 'X' })
    })
  })
})
