import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount } from '@vue/test-utils'

const mockCanvas = {
  setDimensions: vi.fn(),
  renderAll: vi.fn(),
  loadFromJSON: vi.fn().mockResolvedValue(),
  getObjects: vi.fn(() => []),
  toDataURL: vi.fn(() => 'data:image/png;base64,mockImage'),
}

vi.mock('fabric', () => ({
  Canvas: vi.fn(function () {
    return mockCanvas
  }),
}))

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-id'),
}))

import QRCodeLabelPrint from '@components/qr-code-label-print.vue'

describe('QRCodeLabelPrint', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
    // Re-apply mock implementations after clearAllMocks
    mockCanvas.loadFromJSON.mockResolvedValue()
    mockCanvas.getObjects.mockReturnValue([])
    mockCanvas.toDataURL.mockReturnValue('data:image/png;base64,mockImage')
  })

  afterEach(() => {
    vi.clearAllTimers()
    vi.useRealTimers()
  })

  it('renders without errors', () => {
    const wrapper = mount(QRCodeLabelPrint, {
      props: { width: 4, height: 2 },
    })
    expect(wrapper.exists()).toBe(true)
    expect(wrapper.find('.canvas-container').exists()).toBe(true)
  })

  it('does not show image when canvasImage is undefined', () => {
    const wrapper = mount(QRCodeLabelPrint, {
      props: { width: 4, height: 2 },
    })
    expect(wrapper.find('img').exists()).toBe(false)
  })

  it('computes getWidth as width * 96', () => {
    const wrapper = mount(QRCodeLabelPrint, {
      props: { width: 4, height: 2 },
    })
    const state = wrapper.vm.$.setupState
    expect(state.getWidth).toBe(384) // 4 * 96
  })

  it('computes getHeight as height * 96', () => {
    const wrapper = mount(QRCodeLabelPrint, {
      props: { width: 4, height: 3 },
    })
    const state = wrapper.vm.$.setupState
    expect(state.getHeight).toBe(288) // 3 * 96
  })

  it('shows image when canvasImage is set', async () => {
    const wrapper = mount(QRCodeLabelPrint, {
      props: { width: 4, height: 2 },
    })
    const state = wrapper.vm.$.setupState
    state.canvasImage = 'data:image/png;base64,test'
    await wrapper.vm.$nextTick()
    const img = wrapper.find('img')
    expect(img.exists()).toBe(true)
    expect(img.attributes('src')).toBe('data:image/png;base64,test')
  })

  it('defaults qrAttributes to empty array', () => {
    const wrapper = mount(QRCodeLabelPrint, {
      props: { width: 4, height: 2 },
    })
    expect(wrapper.props('qrAttributes')).toEqual([])
  })

  it('loadCanvasTemplate returns early if canvas is null', () => {
    const wrapper = mount(QRCodeLabelPrint, {
      props: { width: 4, height: 2 },
    })
    const state = wrapper.vm.$.setupState
    // loadCanvasTemplate should not throw when canvas is null
    // (canvas is set in onMounted setTimeout which hasn't fired)
    expect(() => state.loadCanvasTemplate({ objects: [] })).not.toThrow()
  })
})
