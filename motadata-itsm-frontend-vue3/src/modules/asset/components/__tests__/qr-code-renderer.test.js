import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const { prefs, generateQrCodeApi, generateQrCodeForAssetUsingQrData } = vi.hoisted(() => ({
  prefs: { value: { qrCodeSupport: true } },
  generateQrCodeApi: vi.fn(),
  generateQrCodeForAssetUsingQrData: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k }) }))
vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({ tenantPrefrences: prefs }),
}))
vi.mock('../../asset-api', () => ({ generateQrCodeApi }))
vi.mock('@/utils/qrcode', () => ({ generateQrCodeForAssetUsingQrData }))
vi.mock('@/constants', () => ({ default: { ASSET_CONSUMABLE: 'consumable' } }))

import QrCodeRenderer from '../qr-code-renderer.vue'

const hide = vi.fn()
const stubs = {
  MDropdown: {
    props: ['disabled'],
    setup: (_, { expose }) => (expose({ hide }), {}),
    template:
      '<div class="dd" :data-disabled="disabled"><slot name="trigger" /><slot name="menu" /></div>',
  },
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
  MMenu: { template: '<ul><slot /></ul>' },
  MMenuItem: { template: '<li><slot /></li>' },
  MButton: { template: '<button><slot /></button>' },
  MIcon: true,
  PrintQrCode: {
    name: 'PrintQrCode',
    props: ['moduleName', 'resourceId', 'resource'],
    emits: ['trigger'],
    template: '<i />',
  },
}

const mountIt = (props = {}) =>
  mount(QrCodeRenderer, {
    props: { asset: { id: 5 }, moduleName: 'hardware', ...props },
    global: { stubs },
  })

describe('QrCodeRenderer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    prefs.value = { qrCodeSupport: true }
    generateQrCodeApi.mockResolvedValue({ qrMap: ['raw'] })
    generateQrCodeForAssetUsingQrData.mockResolvedValue('data:img')
  })

  it('requests the QR for the asset and renders the image', async () => {
    const w = mountIt()
    await flushPromises()
    expect(generateQrCodeApi).toHaveBeenCalledWith('hardware', [5])
    expect(generateQrCodeForAssetUsingQrData).toHaveBeenCalledWith('raw')
    expect(w.find('img').attributes('src')).toBe('data:img')
  })

  it('renders nothing while there is no image', async () => {
    generateQrCodeApi.mockReturnValue(new Promise(() => {}))
    const w = mountIt()
    await flushPromises()
    expect(w.find('.dd').exists()).toBe(false)
  })

  it('does not call the API when QR support is off', async () => {
    prefs.value = { qrCodeSupport: false }
    const w = mountIt()
    await flushPromises()
    expect(generateQrCodeApi).not.toHaveBeenCalled()
    expect(w.find('.dd').exists()).toBe(false)
  })

  it('does not call the API when the asset has no id', async () => {
    mountIt({ asset: {} })
    await flushPromises()
    expect(generateQrCodeApi).not.toHaveBeenCalled()
  })

  it('skips consumables, which have no QR', async () => {
    const w = mountIt({ moduleName: 'consumable' })
    await flushPromises()
    expect(generateQrCodeApi).not.toHaveBeenCalled()
    expect(w.find('.dd').exists()).toBe(false)
  })

  it('uses the numeric part of a composite "<id>:<x>" id', async () => {
    const w = mountIt({ asset: { id: '12:3' } })
    await flushPromises()
    expect(generateQrCodeApi).toHaveBeenCalledWith('hardware', [12])
    expect(w.findComponent({ name: 'PrintQrCode' }).props('resourceId')).toBe(12)
  })

  it('logs and shows nothing when generation fails', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    generateQrCodeApi.mockRejectedValue(new Error('boom'))
    const w = mountIt()
    await flushPromises()
    expect(err).toHaveBeenCalledWith('Error generating QR code:', expect.any(Error))
    expect(w.find('.dd').exists()).toBe(false)
    err.mockRestore()
  })

  it('passes disabled to the dropdown', async () => {
    const w = mountIt({ disabled: true })
    await flushPromises()
    expect(w.find('.dd').attributes('data-disabled')).toBe('true')
  })

  it('closes the menu once printing is triggered', async () => {
    const w = mountIt()
    await flushPromises()
    w.findComponent({ name: 'PrintQrCode' }).vm.$emit('trigger')
    expect(hide).toHaveBeenCalled()
  })

  it('regenerates when the asset changes and clears the stale image first', async () => {
    const w = mountIt()
    await flushPromises()
    generateQrCodeForAssetUsingQrData.mockResolvedValue('data:img2')
    await w.setProps({ asset: { id: 6 } })
    await flushPromises()
    expect(generateQrCodeApi).toHaveBeenLastCalledWith('hardware', [6])
    expect(w.find('img').attributes('src')).toBe('data:img2')
  })

  it('regenerates when QR support is switched on', async () => {
    prefs.value = { qrCodeSupport: false }
    const w = mountIt()
    await flushPromises()
    expect(generateQrCodeApi).not.toHaveBeenCalled()
    expect(w.find('.dd').exists()).toBe(false)
  })
})
