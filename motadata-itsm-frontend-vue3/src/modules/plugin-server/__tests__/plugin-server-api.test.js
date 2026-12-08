import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))

vi.mock('@data/plugin-server', () => ({
  transformPluginRegister: vi.fn((p) => ({ ...p, _register: true })),
  transformPluginRegisterForServer: vi.fn((p) => ({ ...p, _server: true })),
  transformAvailablePlugins: vi.fn((p) => ({ ...p, _available: true })),
}))

import Api from '@api'
import { errorNotification, successNotification } from '@ui'
import {
  getPluginRegistersApi,
  createPluginRegisterApi,
  updatePluginRegisterApi,
  deletePluginRegisterApi,
  getPluginsApi,
  testPluginConfigurationApi,
  getPluginConfigurationApi,
} from '../plugin-server-api'
import {
  transformPluginRegister,
  transformPluginRegisterForServer,
  transformAvailablePlugins,
} from '@data/plugin-server'

describe('plugin-server-api.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('getPluginRegistersApi', () => {
    it('calls POST to /plugin/register/search/byqual', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getPluginRegistersApi({})
      expect(Api.post).toHaveBeenCalledWith(
        '/plugin/register/search/byqual',
        {},
        expect.any(Object)
      )
    })

    it('sets notify:false', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getPluginRegistersApi({})
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ notify: false })
      )
    })

    it('defaults offset to 0 and size to 1000', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getPluginRegistersApi({})
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ offset: 0, size: 1000 }) })
      )
    })

    it('uses provided limit and offset', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [] })
      await getPluginRegistersApi({}, 20, 40)
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ params: expect.objectContaining({ offset: 40, size: 20 }) })
      )
    })

    it('maps objectList through transformPluginRegister', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 1, name: 'Plugin A' }], totalCount: 1 })
      await getPluginRegistersApi({})
      expect(transformPluginRegister).toHaveBeenCalledWith(
        { id: 1, name: 'Plugin A' },
        expect.any(Number),
        expect.any(Array)
      )
    })

    it('returns items and total', async () => {
      Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 5 })
      const result = await getPluginRegistersApi({})
      expect(result.items).toHaveLength(1)
      expect(result.total).toBe(5)
    })

    it('returns empty items when objectList is missing', async () => {
      Api.post.mockResolvedValueOnce({})
      const result = await getPluginRegistersApi({})
      expect(result.items).toEqual([])
    })
  })

  describe('createPluginRegisterApi', () => {
    it('calls POST to /plugin/register', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      await createPluginRegisterApi({ name: 'MyPlugin' })
      expect(Api.post).toHaveBeenCalledWith(
        '/plugin/register',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('transforms payload via transformPluginRegisterForServer', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      const data = { name: 'MyPlugin', identifier: 'com.example' }
      await createPluginRegisterApi(data)
      expect(transformPluginRegisterForServer).toHaveBeenCalledWith(data)
    })

    it('transforms response via transformPluginRegister', async () => {
      Api.post.mockResolvedValueOnce({ id: 1, name: 'MyPlugin' })
      await createPluginRegisterApi({ name: 'MyPlugin' })
      expect(transformPluginRegister).toHaveBeenCalled()
    })

    it('includes success message in request options', async () => {
      Api.post.mockResolvedValueOnce({ id: 1 })
      await createPluginRegisterApi({ name: 'x' })
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  describe('updatePluginRegisterApi', () => {
    it('calls PATCH to /plugin/register/:id', async () => {
      Api.patch.mockResolvedValueOnce({ id: 3 })
      await updatePluginRegisterApi({ id: 3, name: 'Updated' })
      expect(Api.patch).toHaveBeenCalledWith(
        '/plugin/register/3',
        expect.any(Object),
        expect.any(Object)
      )
    })

    it('transforms payload via transformPluginRegisterForServer', async () => {
      Api.patch.mockResolvedValueOnce({ id: 3 })
      const data = { id: 3, name: 'Updated', identifier: 'com.example' }
      await updatePluginRegisterApi(data)
      expect(transformPluginRegisterForServer).toHaveBeenCalledWith(data)
    })

    it('transforms response via transformPluginRegister', async () => {
      Api.patch.mockResolvedValueOnce({ id: 3 })
      await updatePluginRegisterApi({ id: 3 })
      expect(transformPluginRegister).toHaveBeenCalled()
    })

    it('includes success message in request options', async () => {
      Api.patch.mockResolvedValueOnce({ id: 3 })
      await updatePluginRegisterApi({ id: 3, name: 'x' })
      expect(Api.patch).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  describe('deletePluginRegisterApi', () => {
    it('calls DELETE to /plugin/register/:id', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deletePluginRegisterApi(7)
      expect(Api.delete).toHaveBeenCalledWith('/plugin/register/7', expect.any(Object))
    })

    it('includes success message in request options', async () => {
      Api.delete.mockResolvedValueOnce({})
      await deletePluginRegisterApi(1)
      expect(Api.delete).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ message: expect.any(String) })
      )
    })
  })

  describe('getPluginsApi', () => {
    it('calls GET to /plugin/availableplugins', async () => {
      Api.get.mockResolvedValueOnce({ pluginInfoSet: [] })
      await getPluginsApi()
      expect(Api.get).toHaveBeenCalledWith('/plugin/availableplugins')
    })

    it('maps pluginInfoSet through transformAvailablePlugins', async () => {
      Api.get.mockResolvedValueOnce({ pluginInfoSet: [{ identifier: 'com.test', name: 'Test' }] })
      await getPluginsApi()
      expect(transformAvailablePlugins).toHaveBeenCalledWith(
        { identifier: 'com.test', name: 'Test' },
        expect.any(Number),
        expect.any(Array)
      )
    })

    it('returns items array', async () => {
      Api.get.mockResolvedValueOnce({ pluginInfoSet: [{ identifier: 'com.test' }] })
      const result = await getPluginsApi()
      expect(result.items).toHaveLength(1)
    })

    it('returns empty items when pluginInfoSet is missing', async () => {
      Api.get.mockResolvedValueOnce({})
      const result = await getPluginsApi()
      expect(result.items).toEqual([])
    })
  })

  describe('testPluginConfigurationApi', () => {
    it('calls POST to /plugin/test with identifier param', async () => {
      Api.post.mockResolvedValueOnce({ success: true })
      await testPluginConfigurationApi('com.example')
      expect(Api.post).toHaveBeenCalledWith(
        '/plugin/test',
        {},
        expect.objectContaining({ params: { identifier: 'com.example' } })
      )
    })

    it('sets notify:false', async () => {
      Api.post.mockResolvedValueOnce({ success: true })
      await testPluginConfigurationApi('com.example')
      expect(Api.post).toHaveBeenCalledWith(
        expect.any(String),
        expect.any(Object),
        expect.objectContaining({ notify: false })
      )
    })

    it('calls successNotification when response.success is true', async () => {
      Api.post.mockResolvedValueOnce({ success: true })
      await testPluginConfigurationApi('com.example')
      expect(successNotification).toHaveBeenCalledWith(expect.objectContaining({ message: expect.any(String) }))
      expect(errorNotification).not.toHaveBeenCalled()
    })

    it('calls errorNotification when response.success is false', async () => {
      Api.post.mockResolvedValueOnce({ success: false, message: 'Connection failed' })
      await testPluginConfigurationApi('com.example')
      expect(errorNotification).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'Connection failed' })
      )
      expect(successNotification).not.toHaveBeenCalled()
    })

    it('passes the response message to errorNotification on failure', async () => {
      Api.post.mockResolvedValueOnce({ success: false, message: 'Timeout error' })
      await testPluginConfigurationApi('com.example')
      expect(errorNotification).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'Timeout error' })
      )
    })
  })

  describe('getPluginConfigurationApi', () => {
    it('calls GET to /plugin/config', async () => {
      Api.get.mockResolvedValueOnce({ properties: [] })
      await getPluginConfigurationApi('com.example')
      expect(Api.get).toHaveBeenCalledWith('/plugin/config', expect.any(Object))
    })

    it('passes identifier as query param', async () => {
      Api.get.mockResolvedValueOnce({ properties: [] })
      await getPluginConfigurationApi('com.example.plugin')
      expect(Api.get).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ params: { identifier: 'com.example.plugin' } })
      )
    })

    it('returns the raw response', async () => {
      const mockConfig = { properties: [{ name: 'host', fieldType: 'text' }] }
      Api.get.mockResolvedValueOnce(mockConfig)
      const result = await getPluginConfigurationApi('com.example')
      expect(result).toEqual(mockConfig)
    })
  })
})
