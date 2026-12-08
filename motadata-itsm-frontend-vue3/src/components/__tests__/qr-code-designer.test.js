import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { isReactive } from 'vue'

vi.mock('@components/editor/editor-button.vue', () => ({
  default: { name: 'EditorButton', template: '<div><slot /></div>' },
}))

vi.mock('@components/data-picker/font-size-picker.vue', () => ({
  default: { name: 'FontSizePicker', template: '<div><slot /></div>' },
}))

vi.mock('@components/data-picker/font-family-picker.vue', () => ({
  default: { name: 'FontFamilyPicker', template: '<div><slot /></div>' },
}))

vi.mock('@components/color-picker.vue', () => ({
  default: { name: 'ColorPicker', template: '<div><slot /></div>' },
}))

vi.mock('@/editor/font-family', () => ({
  DEFAULT_FONT_FAMILY: 'PT Sans',
}))

vi.mock('@utils/copy-to-clipboard', () => ({
  copyToClipboard: vi.fn(),
}))

vi.mock('@modules/organization/tenant-prefrences-api', () => ({
  assetQRSupportDataApi: vi.fn(() =>
    Promise.resolve({ 1: { key: 'name', name: 'Name', customField: false } })
  ),
}))

vi.mock('@data/attachment', () => ({
  buildImageUrlFromRefFileName: vi.fn((ref) => `https://img/${ref}`),
}))

vi.mock('@modules/asset-management/utils/qr-code-default-data', () => ({
  dummyQRCode: 'data:image/png;base64,dummy',
}))

// Mock fabric heavily — need real constructors (not vi.fn mocks) to support `new`
vi.mock('fabric', () => {
  class Canvas {
    constructor() {
      this.on = vi.fn()
      this.add = vi.fn()
      this.remove = vi.fn()
      this.requestRenderAll = vi.fn()
      this.renderAll = vi.fn()
      this.setDimensions = vi.fn()
      this.getObjects = vi.fn(() => [])
      this.getActiveObject = vi.fn(() => null)
      this.discardActiveObject = vi.fn()
      this.toJSON = vi.fn(() => ({ objects: [] }))
      this.loadFromJSON = vi.fn((_d, cb) => cb && cb())
      this.getWidth = vi.fn(() => 200)
      this.getHeight = vi.fn(() => 200)
      this.width = 200
      this.height = 200
      // fabric v7 renamed bringForward -> bringObjectForward
      this.bringObjectForward = vi.fn()
      this.setActiveObject = vi.fn()
    }
  }
  class Textbox {
    constructor() {
      this.controls = {}
      this.set = vi.fn()
      this.type = 'textbox'
    }
  }
  class FabricImage {
    constructor() {
      this.controls = {}
    }
  }
  class Control {
    constructor(cfg) {
      Object.assign(this, cfg)
    }
  }
  const util = { degreesToRadians: (d) => (d * Math.PI) / 180 }
  return {
    Canvas,
    Textbox,
    Image: FabricImage,
    Control,
    util,
    default: { Canvas, Textbox, Image: FabricImage, Control, util },
  }
})

import QRCodeDesigner from '../qr-code-designer.vue'
import { copyToClipboard } from '@utils/copy-to-clipboard'

describe('QRCodeDesigner', () => {
  let wrapper

  const factory = (props = {}) =>
    shallowMount(QRCodeDesigner, {
      props: {
        width: 2,
        height: 2,
        ...props,
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('mounts without errors', () => {
    wrapper = factory()
    expect(wrapper.exists()).toBe(true)
  })

  it('has component name QRCodeDesigner', () => {
    wrapper = factory()
    expect(wrapper.vm.$options.name).toBe('QRCodeDesigner')
  })

  it('accepts default props', () => {
    wrapper = factory()
    expect(wrapper.props('isEditing')).toBe(false)
    expect(wrapper.props('defaultData')).toEqual({})
  })

  it('computes getWidth as width * 96', () => {
    wrapper = factory({ width: 3, height: 2 })
    expect(wrapper.vm.$.setupState.getWidth).toBe(288)
  })

  it('computes getHeight as height * 96', () => {
    wrapper = factory({ width: 2, height: 4 })
    expect(wrapper.vm.$.setupState.getHeight).toBe(384)
  })

  it('exposes saveCanvasTemplate, loadCanvasTemplate, deleteSelected', () => {
    wrapper = factory()
    expect(typeof wrapper.vm.$.exposed.saveCanvasTemplate).toBe('function')
    expect(typeof wrapper.vm.$.exposed.loadCanvasTemplate).toBe('function')
    expect(typeof wrapper.vm.$.exposed.deleteSelected).toBe('function')
  })

  it('handleCopyField calls copyToClipboard', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.handleCopyField('test text')
    expect(copyToClipboard).toHaveBeenCalledWith('test text')
  })

  it('fontColor defaults to #000000', () => {
    wrapper = factory()
    expect(wrapper.vm.$.setupState.fontColor).toBe('#000000')
  })

  it('imageFile defaults to empty array', () => {
    wrapper = factory()
    expect(wrapper.vm.$.setupState.imageFile).toEqual([])
  })

  it('renderCount defaults to 1', () => {
    wrapper = factory()
    expect(wrapper.vm.$.setupState.renderCount).toBe(1)
  })

  it('toggleBold without active object does nothing', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.canvas = {
      getActiveObject: () => null,
      renderAll: vi.fn(),
    }
    expect(() => wrapper.vm.$.setupState.toggleBold()).not.toThrow()
  })

  it('toggleBold toggles bold on textbox', () => {
    wrapper = factory()
    const setFn = vi.fn()
    const renderAll = vi.fn()
    wrapper.vm.$.setupState.canvas = {
      getActiveObject: () => ({ type: 'textbox', fontWeight: 'normal', set: setFn }),
      renderAll,
    }
    wrapper.vm.$.setupState.toggleBold()
    expect(setFn).toHaveBeenCalledWith('fontWeight', 'bold')
    expect(renderAll).toHaveBeenCalled()
  })

  it('toggleItalic toggles italic on textbox', () => {
    wrapper = factory()
    const setFn = vi.fn()
    wrapper.vm.$.setupState.canvas = {
      getActiveObject: () => ({ type: 'textbox', fontStyle: 'normal', set: setFn }),
      renderAll: vi.fn(),
    }
    wrapper.vm.$.setupState.toggleItalic()
    expect(setFn).toHaveBeenCalledWith('fontStyle', 'italic')
  })

  it('toggleUnderline toggles underline on textbox', () => {
    wrapper = factory()
    const setFn = vi.fn()
    wrapper.vm.$.setupState.canvas = {
      getActiveObject: () => ({ type: 'textbox', underline: false, set: setFn }),
      renderAll: vi.fn(),
    }
    wrapper.vm.$.setupState.toggleUnderline()
    expect(setFn).toHaveBeenCalledWith('underline', true)
  })

  it('handleChangeFontSize sets font size on textbox', () => {
    wrapper = factory()
    const setFn = vi.fn()
    wrapper.vm.$.setupState.canvas = {
      getActiveObject: () => ({ type: 'textbox', set: setFn }),
      renderAll: vi.fn(),
    }
    wrapper.vm.$.setupState.handleChangeFontSize(22)
    expect(setFn).toHaveBeenCalledWith('fontSize', 22)
  })

  it('handleChangeFontFamily sets font family on textbox', () => {
    wrapper = factory()
    const setFn = vi.fn()
    wrapper.vm.$.setupState.canvas = {
      getActiveObject: () => ({ type: 'textbox', set: setFn }),
      renderAll: vi.fn(),
    }
    wrapper.vm.$.setupState.handleChangeFontFamily('Arial')
    expect(setFn).toHaveBeenCalledWith('fontFamily', 'Arial')
  })

  it('handleChangeFontColor sets fill color on textbox', () => {
    wrapper = factory()
    const setFn = vi.fn()
    wrapper.vm.$.setupState.canvas = {
      getActiveObject: () => ({ type: 'textbox', set: setFn }),
      renderAll: vi.fn(),
    }
    wrapper.vm.$.setupState.handleChangeFontColor('#ff0000')
    expect(setFn).toHaveBeenCalledWith('fill', '#ff0000')
  })

  it('handleChangeFontSize does nothing for non-textbox', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.canvas = {
      getActiveObject: () => ({ type: 'image' }),
      renderAll: vi.fn(),
    }
    expect(() => wrapper.vm.$.setupState.handleChangeFontSize(15)).not.toThrow()
  })

  it('deleteSelected removes active object', () => {
    wrapper = factory()
    const remove = vi.fn()
    const discardActiveObject = vi.fn()
    const requestRenderAll = vi.fn()
    wrapper.vm.$.setupState.canvas = {
      getActiveObject: () => ({ id: 1 }),
      remove,
      discardActiveObject,
      requestRenderAll,
    }
    wrapper.vm.$.exposed.deleteSelected()
    expect(remove).toHaveBeenCalled()
    expect(discardActiveObject).toHaveBeenCalled()
    expect(requestRenderAll).toHaveBeenCalled()
  })

  it('deleteSelected does nothing when no active object', () => {
    wrapper = factory()
    const remove = vi.fn()
    wrapper.vm.$.setupState.canvas = {
      getActiveObject: () => null,
      remove,
      discardActiveObject: vi.fn(),
      requestRenderAll: vi.fn(),
    }
    wrapper.vm.$.exposed.deleteSelected()
    expect(remove).not.toHaveBeenCalled()
  })

  it('saveCanvasTemplate returns canvas JSON', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.canvas = {
      toJSON: () => ({ objects: ['a'] }),
    }
    const result = wrapper.vm.$.exposed.saveCanvasTemplate()
    expect(result).toEqual({ objects: ['a'] })
  })

  it('handleImageSubmit invokes addImage path when imageFile has data', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.imageFile = [{ refFileName: 'image.png' }]
    wrapper.vm.$.setupState.imagePopover = { hide: vi.fn() }
    wrapper.vm.$.setupState.canvas = {
      add: vi.fn(),
      bringObjectForward: vi.fn(),
      renderAll: vi.fn(),
    }
    expect(() => wrapper.vm.$.setupState.handleImageSubmit()).not.toThrow()
  })

  it('handleImageSubmit does nothing when no image file', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.imageFile = []
    expect(() => wrapper.vm.$.setupState.handleImageSubmit()).not.toThrow()
  })

  it('loadCanvasTemplate calls loadFromJSON', () => {
    wrapper = factory()
    const loadFromJSON = vi.fn((_d, cb) => cb && cb())
    wrapper.vm.$.setupState.canvas = {
      loadFromJSON,
      getObjects: () => [],
      renderAll: vi.fn(),
    }
    wrapper.vm.$.exposed.loadCanvasTemplate({ objects: [] })
    expect(loadFromJSON).toHaveBeenCalled()
  })

  it('onSelectionUpdated sets selectedObject', () => {
    wrapper = factory()
    const activeObj = { id: 'x' }
    wrapper.vm.$.setupState.canvas = {
      getActiveObject: () => activeObj,
    }
    wrapper.vm.$.setupState.onSelectionUpdated()
    expect(wrapper.vm.$.setupState.selectedObject).toEqual(activeObj)
  })

  // --- Regression: Bug 42662 (fabric.js must not be made deeply reactive) ---
  // Vue 3's reactive Proxy corrupts the referential identity fabric relies on,
  // which broke QR resizing, asset-parameter paste, and text add/delete after
  // the Vue 2 -> Vue 3 migration. selectedObject/canvas must stay raw.
  it('selectedObject holder preserves object identity (not wrapped in a Proxy)', () => {
    wrapper = factory()
    const activeObj = { id: 'text-1', type: 'textbox' }
    wrapper.vm.$.setupState.canvas = {
      getActiveObject: () => activeObj,
    }
    wrapper.vm.$.setupState.onSelectionUpdated()
    const stored = wrapper.vm.$.setupState.selectedObject
    // Must be the SAME reference, not a reactive proxy of it.
    expect(stored).toBe(activeObj)
    expect(isReactive(stored)).toBe(false)
  })

  it('canvas instance is kept non-reactive after mount (markRaw/shallowRef)', async () => {
    wrapper = factory()
    // onMounted awaits import('fabric') before scheduling canvas creation, so the
    // import microtask has to settle before the setTimeout even exists.
    await flushPromises()
    await new Promise((resolve) => setTimeout(resolve, 0))
    const instance = wrapper.vm.$.setupState.canvas
    expect(instance).toBeTruthy()
    // A plain `ref(new Canvas())` would make this a reactive Proxy (the bug).
    expect(isReactive(instance)).toBe(false)
  })

  it('onSelectionCleared resets selectedObject', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.selectedObject = { id: 1 }
    wrapper.vm.$.setupState.onSelectionCleared()
    expect(wrapper.vm.$.setupState.selectedObject).toBe(null)
  })

  it('canvasModifiedCallback emits change event with canvas JSON', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.canvas = {
      toJSON: () => ({ x: 1 }),
    }
    wrapper.vm.$.setupState.canvasModifiedCallback()
    expect(wrapper.emitted('change')).toBeTruthy()
    expect(wrapper.emitted('change')[0]).toEqual([{ x: 1 }])
  })

  it('keepObjectWithinBounds adjusts left/top when negative', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.canvas = { width: 200, height: 200 }
    const target = { left: -5, top: -5, width: 50, height: 50, scaleX: 1, scaleY: 1 }
    wrapper.vm.$.setupState.keepObjectWithinBounds({ target })
    expect(target.left).toBe(0)
    expect(target.top).toBe(0)
  })

  it('keepObjectWithinBounds keeps object within right/bottom bounds', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.canvas = { width: 100, height: 100 }
    const target = { left: 80, top: 80, width: 50, height: 50, scaleX: 1, scaleY: 1 }
    wrapper.vm.$.setupState.keepObjectWithinBounds({ target })
    expect(target.left).toBe(50)
    expect(target.top).toBe(50)
  })

  it('keepObjectScalingWithinBounds enforces min size', () => {
    wrapper = factory()
    wrapper.vm.$.setupState.canvas = { width: 200, height: 200 }
    const target = { left: 10, top: 10, width: 100, height: 100, scaleX: 0.1, scaleY: 0.1 }
    wrapper.vm.$.setupState.keepObjectScalingWithinBounds({ target })
    expect(target.scaleX).toBeGreaterThanOrEqual(0.2)
    expect(target.scaleY).toBeGreaterThanOrEqual(0.2)
  })

  it('addText adds Textbox to canvas', async () => {
    wrapper = factory()
    // Textbox is bound when the dynamic fabric import resolves.
    await flushPromises()
    const add = vi.fn()
    wrapper.vm.$.setupState.canvas = {
      getWidth: () => 500,
      getHeight: () => 500,
      getObjects: () => [],
      add,
    }
    wrapper.vm.$.setupState.addText()
    expect(add).toHaveBeenCalled()
  })
})
