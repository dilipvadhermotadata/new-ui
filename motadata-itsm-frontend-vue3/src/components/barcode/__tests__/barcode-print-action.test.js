import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

const mockGotToPrint = vi.fn()
vi.mock('@utils/barcode', () => ({
  gotToPrint: (...args) => mockGotToPrint(...args),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import BarcodePrintAction from '../barcode-print-action.vue'

describe('BarcodePrintAction', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    const wrapper = mount(BarcodePrintAction, {
      props: { resourceId: 1, moduleName: 'asset' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('renders print icon and label', () => {
    const wrapper = mount(BarcodePrintAction, {
      props: { resourceId: 1, moduleName: 'asset' },
    })
    expect(wrapper.text()).toContain('print_barcode')
  })

  it('trigger emits trigger event and calls gotToPrint after timeout', async () => {
    vi.useFakeTimers()
    const wrapper = mount(BarcodePrintAction, {
      props: { resourceId: 42, moduleName: 'asset' },
    })
    const state = wrapper.vm.$.setupState
    state.trigger()
    expect(wrapper.emitted('trigger')).toBeFalsy()
    vi.advanceTimersByTime(400)
    expect(wrapper.emitted('trigger')).toBeTruthy()
    expect(mockGotToPrint).toHaveBeenCalledWith({ assetIds: [42], moduleName: 'asset' })
    vi.useRealTimers()
  })

  it('handleGotToPrint calls gotToPrint with correct args', () => {
    const wrapper = mount(BarcodePrintAction, {
      props: { resourceId: 7, moduleName: 'ci' },
    })
    wrapper.vm.$.setupState.handleGotToPrint()
    expect(mockGotToPrint).toHaveBeenCalledWith({ assetIds: [7], moduleName: 'ci' })
  })

  it('renders slot content when provided', () => {
    const wrapper = mount(BarcodePrintAction, {
      props: { resourceId: 1, moduleName: 'asset' },
      slots: { trigger: '<span class="custom-trigger">Print</span>' },
    })
    expect(wrapper.find('.custom-trigger').exists()).toBe(true)
  })
})
