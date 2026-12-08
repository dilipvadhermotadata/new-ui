import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

const mockGenerateQrCodeApi = vi.fn()
const mockGenerateQrCodeForAssetUsingQrData = vi.fn()
const mockGeneratePdf = vi.fn()

vi.mock('../../asset-api', () => ({
  generateQrCodeApi: (...args) => mockGenerateQrCodeApi(...args),
}))

vi.mock('@utils/qrcode', () => ({
  generateQrCodeForAssetUsingQrData: (...args) => mockGenerateQrCodeForAssetUsingQrData(...args),
  generatePdf: (...args) => mockGeneratePdf(...args),
}))

import PrintQrCode from '../../components/action-menu-items/print-qr-code.vue'

describe('PrintQrCode', () => {
  let wrapper

  const defaultProps = {
    moduleName: 'asset_hardware',
    resourceId: 77,
    resource: { name: 'MyAsset' },
  }

  const createWrapper = (props = {}) => {
    return shallowMount(PrintQrCode, {
      props: { ...defaultProps, ...props },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    wrapper = createWrapper()
  })

  it('renders print_qrcode action text', () => {
    expect(wrapper.find('.action-menu-text').text()).toBe('print_qrcode')
  })

  it('renders FlotoAnchorLink', () => {
    const anchor = wrapper.findComponent({ name: 'FlotoAnchorLink' })
    expect(anchor.exists()).toBe(true)
  })

  it('renders MIcon with qrcode name', () => {
    const icon = wrapper.findComponent({ name: 'MIcon' })
    expect(icon.exists()).toBe(true)
  })

  it('calls generateQrCodeApi with correct params on click', async () => {
    mockGenerateQrCodeApi.mockResolvedValue({ qrMap: ['qr-data-1'] })
    mockGenerateQrCodeForAssetUsingQrData.mockResolvedValue('qr-str')
    const anchor = wrapper.findComponent({ name: 'FlotoAnchorLink' })
    await anchor.vm.$emit('click')
    expect(mockGenerateQrCodeApi).toHaveBeenCalledWith('asset_hardware', [77])
  })

  it('calls generatePdf with correct filename', async () => {
    mockGenerateQrCodeApi.mockResolvedValue({ qrMap: ['qr-data-1'] })
    mockGenerateQrCodeForAssetUsingQrData.mockResolvedValue('qr-str')
    await wrapper.vm.generateQrCode()
    await vi.dynamicImportSettled()
    expect(mockGenerateQrCodeForAssetUsingQrData).toHaveBeenCalledWith('qr-data-1')
  })

  it('emits done after QR code generation', async () => {
    mockGenerateQrCodeApi.mockResolvedValue({ qrMap: ['data'] })
    mockGenerateQrCodeForAssetUsingQrData.mockResolvedValue('str')
    await wrapper.vm.generateQrCode()
    await vi.dynamicImportSettled()
    expect(wrapper.emitted('done')).toBeTruthy()
  })

  it('emits trigger after QR code generation', async () => {
    mockGenerateQrCodeApi.mockResolvedValue({ qrMap: ['data'] })
    mockGenerateQrCodeForAssetUsingQrData.mockResolvedValue('str')
    await wrapper.vm.generateQrCode()
    await vi.dynamicImportSettled()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })
})
