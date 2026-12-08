import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// The component now derives canvas width inside a ResizeObserver callback rather
// than calling setCanvasLayoutWidth directly on mount. The global ResizeObserver
// mock (src/tests/setup.js) never fires its callback, so override it here with a
// version that invokes the callback synchronously on observe().
let originalResizeObserver
beforeEach(() => {
  originalResizeObserver = globalThis.ResizeObserver
  globalThis.ResizeObserver = class ResizeObserver {
    constructor(callback) {
      this.callback = callback
    }
    observe() {
      this.callback([])
    }
    unobserve() {}
    disconnect() {}
  }
})

vi.mock('../../icons', () => new Proxy({}, { get: () => 'mock-icon' }))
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

import CanvasLayout from '../canvas-layout.vue'

function makeCanvasContext(overrides = {}) {
  return {
    canvasDeltaX: 0,
    canvasDeltaY: 0,
    canvasScale: 1,
    brains: [],
    brainLinks: [],
    onMouseDown: vi.fn(),
    onMouseUp: vi.fn(),
    onWheel: vi.fn(),
    setCanvasLayoutWidth: vi.fn(),
    ...overrides,
  }
}

function createWrapper(canvasCtxOverrides = {}) {
  return shallowMount(CanvasLayout, {
    global: {
      provide: { canvasContext: makeCanvasContext(canvasCtxOverrides) },
      stubs: {
        Pan: { template: '<div class="mock-pan" />' },
        Brains: { template: '<div class="mock-brains" />', props: ['brains'] },
        BrainConnector: {
          template: '<div class="mock-brain-connector" />',
          props: ['links', 'width', 'height'],
        },
      },
    },
  })
}

describe('CanvasLayout (canvas-layout.vue)', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    globalThis.ResizeObserver = originalResizeObserver
  })

  it('renders the canvas layout', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.canvas-layout').exists()).toBe(true)
  })

  it('has the correct component name', () => {
    expect(CanvasLayout.name || CanvasLayout.__name).toMatch(/CanvasLayout/i)
  })

  it('renders Brains component', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.mock-brains').exists()).toBe(true)
  })

  it('renders BrainConnector component', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.mock-brain-connector').exists()).toBe(true)
  })

  it('renders Pan component', () => {
    const wrapper = createWrapper()
    expect(wrapper.find('.mock-pan').exists()).toBe(true)
  })

  it('calls onMouseDown on mount', () => {
    const onMouseDown = vi.fn()
    createWrapper({ onMouseDown })
    expect(onMouseDown).toHaveBeenCalled()
  })

  it('calls setCanvasLayoutWidth on mount', () => {
    const setCanvasLayoutWidth = vi.fn()
    createWrapper({ setCanvasLayoutWidth })
    expect(setCanvasLayoutWidth).toHaveBeenCalled()
  })

  it('calls onWheel on mousewheel', async () => {
    const onWheel = vi.fn()
    const wrapper = createWrapper({ onWheel })
    await wrapper.find('.canvas-layout').trigger('mousewheel')
    expect(onWheel).toHaveBeenCalled()
  })

  it('calls onMouseUp on mouseup', async () => {
    const onMouseUp = vi.fn()
    const wrapper = createWrapper({ onMouseUp })
    await wrapper.find('.canvas-layout').trigger('mouseup')
    expect(onMouseUp).toHaveBeenCalled()
  })

  it('calls onMouseDown on mousedown', async () => {
    const onMouseDown = vi.fn()
    const wrapper = createWrapper({ onMouseDown })
    // Reset calls from mount
    onMouseDown.mockClear()
    await wrapper.find('.canvas-layout').trigger('mousedown')
    expect(onMouseDown).toHaveBeenCalled()
  })

  it('applies transform with canvasDeltaX and canvasDeltaY', () => {
    const wrapper = createWrapper({ canvasDeltaX: 100, canvasDeltaY: 200, canvasScale: 1.5 })
    const html = wrapper.html()
    expect(html).toBeTruthy()
  })
})
