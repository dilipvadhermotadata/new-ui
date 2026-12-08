import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@data/qualification', () => ({
  buildFlatQualificationStructure: vi.fn((q) => ({ flat: q })),
  buildRelationalQualificationStructure: vi.fn((f, op, v) => ({ field: f, op, value: v })),
}))
vi.mock('@data/usb-configuration', () => ({
  transformUsbConfiguration: vi.fn((d) => ({ ...d, transformed: true })),
  transformUsbConfigurationForServer: vi.fn((d) => ({ ...d, server: true })),
}))

import Api from '@api'
import {
  getUsbConfigurationSupportedDataApi,
  getUsbConfigurationApi,
  deleteUsbConfigurationApi,
  createUsbConfigurationApi,
  updateUsbConfigurationApi,
} from '../../api/usb-configuration-api'

describe('usb-configuration API', () => {
  beforeEach(() => { vi.clearAllMocks() })

  it('getUsbConfigurationSupportedDataApi calls correct GET endpoint', async () => {
    Api.get.mockResolvedValueOnce({})
    await getUsbConfigurationSupportedDataApi()
    expect(Api.get).toHaveBeenCalledWith('/asset/configuration/usbconfiguration/supporteddata')
  })

  it('getUsbConfigurationApi posts to /asset/configuration/usbconfiguration/search/byqual', async () => {
    Api.post.mockResolvedValueOnce({ objectList: [{ id: 1 }], totalCount: 1 })
    const result = await getUsbConfigurationApi({}, null, 10, 0)
    expect(Api.post).toHaveBeenCalledWith(
      '/asset/configuration/usbconfiguration/search/byqual',
      expect.any(Object),
      expect.any(Object)
    )
    expect(result).toHaveProperty('items')
    expect(result).toHaveProperty('total', 1)
  })

  it('deleteUsbConfigurationApi deletes correct endpoint', async () => {
    Api.delete.mockResolvedValueOnce({})
    await deleteUsbConfigurationApi(5)
    expect(Api.delete).toHaveBeenCalledWith('/asset/configuration/usbconfiguration/5', expect.any(Object))
  })

  it('createUsbConfigurationApi posts to correct endpoint', async () => {
    Api.post.mockResolvedValueOnce({ id: 1 })
    await createUsbConfigurationApi({ type: 'mouse' })
    expect(Api.post).toHaveBeenCalledWith(
      '/asset/configuration/usbconfiguration',
      expect.any(Object),
      expect.any(Object)
    )
  })

  it('updateUsbConfigurationApi patches correct endpoint', async () => {
    Api.patch.mockResolvedValueOnce({ id: 3 })
    await updateUsbConfigurationApi({ id: 3, type: 'keyboard' })
    expect(Api.patch).toHaveBeenCalledWith(
      '/asset/configuration/usbconfiguration/3',
      expect.any(Object),
      expect.any(Object)
    )
  })
})
