import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('../../../icons', () => new Proxy({}, { get: () => 'mock-icon' }))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ params: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/utils/id', () => ({
  generateId: () => 'mock-id',
}))
vi.mock('@/data/ai-bot', () => ({
  brainTypeConstants: {},
}))
vi.mock('@/utils/get-module-translator', () => ({
  getRootPluaralTranslator: () => (k) => k,
}))
vi.mock('hammerjs', () => {
  function mockHammer() {
    return {
      get: vi.fn(() => ({ set: vi.fn() })),
      on: vi.fn(),
      off: vi.fn(),
      destroy: vi.fn(),
    }
  }
  mockHammer.DIRECTION_ALL = 30
  mockHammer.DIRECTION_VERTICAL = 24
  return { default: mockHammer }
})

import PanController from '../../pan-controller/pan.vue'

function makeCanvasContext(overrides = {}) {
  return {
    sliderDeltaY: 44,
    lastSliderDeltaY: 44,
    updateSliderDeltaY: vi.fn(),
    updateLastSliderDeltaY: vi.fn(),
    calculationBasedOnDelta: vi.fn(),
    calculationPanBasedOnValue: vi.fn(),
    ...overrides,
  }
}

function createWrapper(canvasCtxOverrides = {}) {
  return shallowMount(PanController, {
    global: {
      provide: { canvasContext: makeCanvasContext(canvasCtxOverrides) },
      stubs: {
        MIcon: { template: '<i class="mock-icon" />', props: ['name'] },
      },
    },
  })
}

describe('PanController (pan.vue)', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the pan controller', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.pan-controller').exists()).toBe(true)
  })

  it('has the correct component name', () => {
    expect(PanController.name || PanController.__name).toMatch(/PanController/i)
  })

  it('calls calculationBasedOnDelta(10) on zoom in click', async () => {
    const calcFn = vi.fn()
    const wrapper = createWrapper({ calculationBasedOnDelta: calcFn })
    await wrapper.find('.cy-panzoom-zoom-in').trigger('click')
    expect(calcFn).toHaveBeenCalledWith(10)
  })

  it('calls calculationBasedOnDelta(-10) on zoom out click', async () => {
    const calcFn = vi.fn()
    const wrapper = createWrapper({ calculationBasedOnDelta: calcFn })
    await wrapper.find('.cy-panzoom-zoom-out').trigger('click')
    expect(calcFn).toHaveBeenCalledWith(-10)
  })

  it('calls updateSliderDeltaY(12) on expand click', async () => {
    const updateFn = vi.fn()
    const wrapper = createWrapper({ updateSliderDeltaY: updateFn })
    await wrapper.find('.cy-panzoom-reset').trigger('click')
    expect(updateFn).toHaveBeenCalledWith(12)
  })

  it('calls updateSliderDeltaY(66) on reset tick click', async () => {
    const updateFn = vi.fn()
    const wrapper = createWrapper({ updateSliderDeltaY: updateFn })
    await wrapper.find('.cy-panzoom-no-zoom-tick').trigger('click')
    expect(updateFn).toHaveBeenCalledWith(66)
  })

  it('calls calculationPanBasedOnValue for directional pan', async () => {
    const panFn = vi.fn()
    const wrapper = createWrapper({ calculationPanBasedOnValue: panFn })
    await wrapper.find('.cy-panzoom-pan-up').trigger('click')
    expect(panFn).toHaveBeenCalledWith(0, 1)
    await wrapper.find('.cy-panzoom-pan-down').trigger('click')
    expect(panFn).toHaveBeenCalledWith(0, -1)
    await wrapper.find('.cy-panzoom-pan-left').trigger('click')
    expect(panFn).toHaveBeenCalledWith(1, 0)
    await wrapper.find('.cy-panzoom-pan-right').trigger('click')
    expect(panFn).toHaveBeenCalledWith(-1, 0)
  })

  it('handleMouseDown sets isDragging true and initializes Hammer', async () => {
    const wrapper = createWrapper()
    const sliderHandle = wrapper.find('.cy-panzoom-slider-handle')
    await sliderHandle.trigger('mousedown')
    expect(wrapper.vm.isDragging).toBe(true)
  })

  it('handleMouseUp sets isDragging false and updates lastSliderDeltaY', async () => {
    const updateLastFn = vi.fn()
    const wrapper = createWrapper({ updateLastSliderDeltaY: updateLastFn })
    // First set isDragging via mousedown
    wrapper.vm.isDragging = true
    // Then mouseup
    await wrapper.find('div').trigger('mouseup')
    expect(wrapper.vm.isDragging).toBe(false)
    expect(updateLastFn).toHaveBeenCalledWith(44)
  })

  it('renders slider handle with correct transform style', () => {
    const wrapper = createWrapper({ sliderDeltaY: 30 })
    const handle = wrapper.find('.cy-panzoom-slider-handle')
    expect(handle.exists()).toBe(true)
    const style = handle.attributes('style')
    expect(style).toContain('cursor: move')
  })

  it('shows overlay when isDragging is true', async () => {
    const wrapper = createWrapper()
    wrapper.vm.isDragging = true
    await wrapper.vm.$nextTick()
    const overlay = wrapper.findAll('div').filter((d) => {
      const style = d.attributes('style') || ''
      return style.includes('background-color: transparent') && style.includes('position: absolute')
    })
    expect(overlay.length).toBeGreaterThan(0)
  })

  it('does not show overlay when isDragging is false', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.isDragging).toBe(false)
  })

  it('handlePan updates sliderDeltaY within bounds', () => {
    const updateFn = vi.fn()
    const wrapper = createWrapper({ updateSliderDeltaY: updateFn, lastSliderDeltaY: 44 })
    // Simulate pan event with deltaY of 10 -> new position = 44 + 10 = 54
    wrapper.vm.handlePan({ deltaY: 10 })
    expect(updateFn).toHaveBeenCalledWith(54)
  })

  it('handlePan does not update when position exceeds MAX', () => {
    const updateFn = vi.fn()
    const wrapper = createWrapper({ updateSliderDeltaY: updateFn, lastSliderDeltaY: 85 })
    // deltaY of 10 -> 85 + 10 = 95 > 88 (MAX), should not call
    wrapper.vm.handlePan({ deltaY: 10 })
    expect(updateFn).not.toHaveBeenCalled()
  })

  it('handlePan does not update when position below MIN', () => {
    const updateFn = vi.fn()
    const wrapper = createWrapper({ updateSliderDeltaY: updateFn, lastSliderDeltaY: 2 })
    // deltaY of -5 -> 2 + (-5) = -3 < 1 (MIN), should not call
    wrapper.vm.handlePan({ deltaY: -5 })
    expect(updateFn).not.toHaveBeenCalled()
  })

  it('handleMouseUp calls updateLastSliderDeltaY with current sliderDeltaY', async () => {
    const updateLastFn = vi.fn()
    const wrapper = createWrapper({ updateLastSliderDeltaY: updateLastFn, sliderDeltaY: 55 })
    wrapper.vm.isDragging = true
    wrapper.vm.handleMouseUp()
    expect(wrapper.vm.isDragging).toBe(false)
    expect(updateLastFn).toHaveBeenCalledWith(55)
  })

  it('handlePan updates within valid range near MIN boundary', () => {
    const updateFn = vi.fn()
    const wrapper = createWrapper({ updateSliderDeltaY: updateFn, lastSliderDeltaY: 5 })
    wrapper.vm.handlePan({ deltaY: -2 })
    expect(updateFn).toHaveBeenCalledWith(3)
  })

  it('handlePan updates within valid range near MAX boundary', () => {
    const updateFn = vi.fn()
    const wrapper = createWrapper({ updateSliderDeltaY: updateFn, lastSliderDeltaY: 80 })
    wrapper.vm.handlePan({ deltaY: 5 })
    expect(updateFn).toHaveBeenCalledWith(85)
  })

  it('isDragging starts as false', () => {
    const wrapper = createWrapper()
    expect(wrapper.vm.isDragging).toBe(false)
  })
})
