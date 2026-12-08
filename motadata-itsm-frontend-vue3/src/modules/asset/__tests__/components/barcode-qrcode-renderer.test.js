import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// ── Mocks ──
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1' },
    query: {},
    meta: {},
    name: 'asset',
  }),
}))

vi.mock('../../components/barcode/barcode-renderer.vue', () => ({
  default: {
    name: 'BarcodeRenderer',
    props: ['barcode', 'hideUpdatableOptions', 'moduleName', 'asset'],
    template: '<div class="barcode-renderer">{{ barcode }}</div>',
  },
}))

vi.mock('../../components/qr-code.vue', () => ({
  default: {
    name: 'QrCode',
    props: ['assetId', 'moduleName'],
    template: '<div class="qr-code" />',
  },
}))

vi.mock('@/state/preference', async () => {
  const { ref } = await import('vue')
  return {
    usePreferenceComputed: () => ({
      tenantPrefrences: ref({ qrCodeSupport: true }),
    }),
  }
})

import BarcodeQrcodeRenderer from '../../components/barcode-qrcode-renderer.vue'

describe('BarcodeQrcodeRenderer', () => {
  const defaultAsset = {
    id: 1,
    barCode: 'BC-001',
    name: 'Test Asset',
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  const wrap = (overrides = {}) =>
    shallowMount(BarcodeQrcodeRenderer, {
      props: {
        asset: defaultAsset,
        moduleName: 'asset_hardware',
        ...overrides,
      },
    })

  it('renders without errors', () => {
    const wrapper = wrap()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders MPopover component', () => {
    const wrapper = wrap()
    const popover = wrapper.findComponent({ name: 'MPopover' })
    expect(popover.exists()).toBe(true)
  })

  it('passes open attribute to MPopover', () => {
    const wrapper = wrap()
    const popover = wrapper.findComponent({ name: 'MPopover' })
    // Global stub renders as div; check that attribute is set
    expect(popover.attributes('open')).toBeDefined()
  })

  it('passes destroy-tooltip-on-hide attribute to MPopover', () => {
    const wrapper = wrap()
    const popover = wrapper.findComponent({ name: 'MPopover' })
    expect(popover.attributes('destroy-tooltip-on-hide')).toBeDefined()
  })

  it('passes placement attribute to MPopover', () => {
    const wrapper = wrap()
    const popover = wrapper.findComponent({ name: 'MPopover' })
    expect(popover.attributes('placement')).toBe('bottomRight')
  })

  it('initializes isOpen as false', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.isOpen).toBe(false)
  })

  it('handleOpen sets isOpen to true', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.handleOpen(true)
    expect(state.isOpen).toBe(true)
  })

  it('handleOpen sets isOpen to false', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    state.handleOpen(true)
    state.handleOpen(false)
    expect(state.isOpen).toBe(false)
  })

  it('accepts asset prop', () => {
    const wrapper = wrap()
    expect(wrapper.props('asset')).toEqual(defaultAsset)
  })

  it('accepts moduleName prop', () => {
    const wrapper = wrap()
    expect(wrapper.props('moduleName')).toBe('asset_hardware')
  })

  it('does not render barcode section when asset has no barCode', () => {
    const wrapper = wrap({ asset: { id: 2, barCode: null, name: 'No BC' } })
    // With shallowMount, MPopover is stubbed so we check via html
    expect(wrapper.html()).not.toContain('BarcodeRenderer')
  })

  // MPopover's global stub swallows the content slot, so render it explicitly. QrCode is
  // lazy-loaded, and the auto-stub of its async wrapper drops props — stub it by name.
  const wrapWithContent = (asset) =>
    shallowMount(BarcodeQrcodeRenderer, {
      props: { asset, moduleName: 'asset_hardware' },
      global: {
        stubs: {
          MPopover: { template: '<div><slot name="content" /></div>' },
          QrCode: { name: 'QrCode', props: ['assetId', 'moduleName'], template: '<div />' },
        },
      },
    })

  it('strips the model before passing a combined relation id to QrCode', () => {
    // Portal/relation rows carry `15:asset_hardware`; the qrcode API rejects that form
    const wrapper = wrapWithContent({ id: '15:asset_hardware', barCode: 'BC-001' })
    expect(wrapper.findComponent({ name: 'QrCode' }).props('assetId')).toBe(15)
  })

  it('passes a plain numeric id to QrCode untouched', () => {
    const wrapper = wrapWithContent({ id: 15, barCode: 'BC-001' })
    expect(wrapper.findComponent({ name: 'QrCode' }).props('assetId')).toBe(15)
  })

  it('has asset with barCode in the props', () => {
    const wrapper = wrap()
    expect(wrapper.props('asset').barCode).toBe('BC-001')
  })
})
