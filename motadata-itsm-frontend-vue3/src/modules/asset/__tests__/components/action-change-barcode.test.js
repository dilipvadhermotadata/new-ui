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

const mockChangeAssociateBracodeApi = vi.fn().mockResolvedValue({})
vi.mock('../../asset-api', () => ({
  changeAssociateBracodeApi: (...args) => mockChangeAssociateBracodeApi(...args),
}))

import ChangeBarcode from '../../components/action-menu-items/change-barcode.vue'

describe('ChangeBarcode', () => {
  let wrapper

  const defaultProps = {
    asset: { id: 101, name: 'Test Asset' },
    moduleName: 'asset_hardware',
  }

  const createWrapper = (props = {}) => {
    return shallowMount(ChangeBarcode, {
      props: { ...defaultProps, ...props },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    wrapper = createWrapper()
  })

  it('renders without error', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct component name', () => {
    expect(wrapper.vm.$options.name).toBe('ChangeBarcode')
  })

  it('renders MPopover component', () => {
    const popover = wrapper.findComponent({ name: 'MPopover' })
    expect(popover.exists()).toBe(true)
  })

  it('receives correct asset prop', () => {
    expect(wrapper.props('asset')).toEqual({ id: 101, name: 'Test Asset' })
  })

  it('receives correct moduleName prop', () => {
    expect(wrapper.props('moduleName')).toBe('asset_hardware')
  })

  it('emits submit with barCode value on form submit', async () => {
    wrapper.vm.barCode = 'ABC123'
    wrapper.vm.changeBarcodePopoverRef = { hide: vi.fn() }
    wrapper.vm.handleFormSubmit()
    expect(wrapper.emitted('submit')).toBeTruthy()
    expect(wrapper.emitted('submit')[0]).toEqual([{ barCode: 'ABC123' }])
  })

  it('emits trigger on form submit', () => {
    wrapper.vm.changeBarcodePopoverRef = { hide: vi.fn() }
    wrapper.vm.handleFormSubmit()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('calls changeAssociateBracodeApi on generateNewBarcode', async () => {
    mockChangeAssociateBracodeApi.mockResolvedValue({})
    wrapper.vm.changeBarcodePopoverRef = { hide: vi.fn() }
    await wrapper.vm.generateNewBarcode()
    expect(mockChangeAssociateBracodeApi).toHaveBeenCalledWith('asset_hardware', 101)
  })

  it('emits refresh and trigger after successful barcode generation', async () => {
    mockChangeAssociateBracodeApi.mockResolvedValue({})
    wrapper.vm.changeBarcodePopoverRef = { hide: vi.fn() }
    await wrapper.vm.generateNewBarcode()
    expect(wrapper.emitted('refresh')).toBeTruthy()
    expect(wrapper.emitted('trigger')).toBeTruthy()
  })

  it('initializes barCode as undefined', () => {
    expect(wrapper.vm.barCode).toBeUndefined()
  })
})

// ---------------------------------------------------------------------------
// v-model wiring — FlotoFormItem lives inside MPopover's named #content slot,
// which the global MPopover stub does not render. Override it locally.
// ---------------------------------------------------------------------------
describe('ChangeBarcode — v-model binding', () => {
  const popoverStub = {
    name: 'MPopover',
    template:
      '<div class="stub-MPopover"><slot name="trigger" /><slot name="content" /><slot /></div>',
  }

  const mountWithContent = (props = {}) =>
    shallowMount(ChangeBarcode, {
      props: { asset: { id: 101, name: 'Test Asset' }, moduleName: 'asset_hardware', ...props },
      global: { stubs: { MPopover: popoverStub } },
    })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the barcode FlotoFormItem inside the popover content slot', () => {
    const w = mountWithContent()
    expect(w.findComponent({ name: 'FlotoFormItem' }).exists()).toBe(true)
  })

  it('updates barCode when FlotoFormItem emits update:modelValue', async () => {
    const w = mountWithContent()
    await w.findComponent({ name: 'FlotoFormItem' }).vm.$emit('update:modelValue', 'SCAN-9')
    expect(w.vm.barCode).toBe('SCAN-9')
  })

  it('emits submit with the barCode received through v-model', async () => {
    const w = mountWithContent()
    await w.findComponent({ name: 'FlotoFormItem' }).vm.$emit('update:modelValue', 'SCAN-9')
    w.vm.changeBarcodePopoverRef = { hide: vi.fn() }
    w.vm.handleFormSubmit()
    expect(w.emitted('submit')[0]).toEqual([{ barCode: 'SCAN-9' }])
  })

  it('passes the required rule and label key to the barcode FlotoFormItem', () => {
    const w = mountWithContent()
    const item = w.findComponent({ name: 'FlotoFormItem' })
    expect(item.attributes('rules')).toBe('required')
    expect(item.attributes('label')).toBe('associate_a_barcode')
  })
})
