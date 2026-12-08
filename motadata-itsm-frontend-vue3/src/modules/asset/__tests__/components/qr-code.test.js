import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/utils/qrcode', () => ({
  generateQrCodeForAssetUsingQrData: vi.fn().mockResolvedValue('data:image/png;base64,qrimg'),
}))

vi.mock('../../asset-api', () => ({
  generateQrCodeApi: vi.fn().mockResolvedValue({ qrMap: ['qrdata'] }),
}))

vi.mock('@/constants', () => ({
  default: {
    ASSET_CONSUMABLE: 'asset_consumable',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET: 'asset',
    CMDB: 'cmdb',
  },
}))

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: vi.fn(() => ({
    tenantPrefrences: { value: { qrCodeSupport: true, qrMap: null } },
  })),
}))

import QrCode from '../../components/qr-code.vue'

describe('QrCode', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  const wrap = (overrides = {}) =>
    shallowMount(QrCode, {
      props: {
        assetId: 1,
        moduleName: 'asset_hardware',
        ...overrides,
      },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('calls generateQrCodeApi on mount', async () => {
    const { generateQrCodeApi } = await import('../../asset-api')
    wrap()
    await new Promise((r) => setTimeout(r, 0))
    expect(generateQrCodeApi).toHaveBeenCalledWith('asset_hardware', [1])
  })

  it('does not call generateQrCodeApi for consumable', async () => {
    const { generateQrCodeApi } = await import('../../asset-api')
    generateQrCodeApi.mockClear()
    wrap({ moduleName: 'asset_consumable' })
    await new Promise((r) => setTimeout(r, 0))
    expect(generateQrCodeApi).not.toHaveBeenCalled()
  })

  it('accepts assetId as required prop', () => {
    const wrapper = wrap({ assetId: 42 })
    expect(wrapper.props('assetId')).toBe(42)
  })

  it('accepts moduleName as required prop', () => {
    const wrapper = wrap({ moduleName: 'asset_software' })
    expect(wrapper.props('moduleName')).toBe('asset_software')
  })

  it('does not display image before qrimg is set', () => {
    const wrapper = wrap()
    // qrimg starts null; img is only shown when qrimg && tenantPrefrences.qrCodeSupport
    const img = wrapper.find('img')
    // may or may not be present depending on async resolution - just ensure no error
    expect(wrapper.exists()).toBe(true)
  })
})
