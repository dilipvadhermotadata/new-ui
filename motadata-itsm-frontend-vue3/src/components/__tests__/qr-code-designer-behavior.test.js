import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const h = vi.hoisted(() => ({
  canvases: [],
  textboxes: [],
  images: [],
  errorToast: vi.fn(),
  copy: vi.fn(),
  fields: {},
}))

vi.mock('@ui/services/toast', () => ({ useToasts: () => ({ errorToast: h.errorToast }) }))
vi.mock('@utils/copy-to-clipboard', () => ({ copyToClipboard: h.copy }))
vi.mock('@modules/organization/tenant-prefrences-api', () => ({
  assetQRSupportDataApi: vi.fn(() => Promise.resolve(h.fields)),
}))
vi.mock('@data/attachment', () => ({
  buildImageUrlFromRefFileName: (ref) => `https://img/${ref}`,
}))
vi.mock('@modules/asset-management/utils/qr-code-default-data', () => ({
  dummyQRCode: 'data:image/png;base64,dummy',
}))

vi.mock('fabric', () => {
  class Canvas {
    constructor(id, opts) {
      this.id = id
      this.opts = opts
      this.handlers = {}
      this.objs = []
      this.active = null
      this.width = 500
      this.height = 500
      this.add = vi.fn((o) => this.objs.push(o))
      this.remove = vi.fn()
      this.requestRenderAll = vi.fn()
      this.renderAll = vi.fn()
      this.setDimensions = vi.fn()
      this.discardActiveObject = vi.fn()
      this.bringObjectForward = vi.fn()
      this.loadFromJSON = vi.fn((_d, cb) => cb())
      this.toJSON = vi.fn(() => ({ objects: this.objs.length }))
      this.getWidth = () => this.width
      this.getHeight = () => this.height
      this.getObjects = () => this.objs
      this.getActiveObject = () => this.active
      this.on = (name, fn) => {
        this.handlers[name] = fn
      }
      h.canvases.push(this)
    }
  }
  class Textbox {
    constructor(text, opts) {
      this.text = text
      this.opts = opts
      this.type = 'textbox'
      this.controls = {}
      this.set = vi.fn((k, v) => {
        this[k] = v
      })
      h.textboxes.push(this)
    }
  }
  class FabricImage {
    constructor(el, opts) {
      this.el = el
      this.opts = opts
      this.controls = {}
      h.images.push(this)
    }
  }
  class Control {
    constructor(cfg) {
      Object.assign(this, cfg)
    }
  }
  const util = { degreesToRadians: (d) => d }
  return { Canvas, Textbox, Image: FabricImage, Control, util }
})

import QRCodeDesigner from '../qr-code-designer.vue'

const stub = (name, extra = {}) => ({
  name,
  template: '<div><slot /><slot name="trigger" /></div>',
  ...extra,
})

let wrappers = []
let imageOutcome = 'load'

const mountDesigner = async (props = {}) => {
  const w = shallowMount(QRCodeDesigner, {
    props: { width: 2, height: 2, ...props },
    global: {
      stubs: {
        EditorButton: stub('EditorButton'),
        FontSizePicker: stub('FontSizePicker'),
        FontFamilyPicker: stub('FontFamilyPicker'),
        ColorPicker: stub('ColorPicker'),
        MPopover: stub('MPopover', { methods: { hide: h.hide } }),
        MTag: stub('MTag'),
        MTooltip: stub('MTooltip'),
        FlotoForm: stub('FlotoForm'),
        FlotoFormItem: stub('FlotoFormItem'),
        FlotoAttachment: stub('FlotoAttachment'),
      },
    },
  })
  wrappers.push(w)
  await settle()
  return w
}

const settle = async () => {
  await vi.dynamicImportSettled()
  await flushPromises()
  vi.runAllTimers()
  await flushPromises()
}
const canvasOf = () => h.canvases[h.canvases.length - 1]
const sizeUpdate = (w, name, value) =>
  w.findComponent({ name }).vm.$emit('update:model-value', value)
const click = (w, title) => w.find(`[title="${title}"]`).trigger('click')

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['setTimeout'] })
  h.canvases.length = 0
  h.textboxes.length = 0
  h.images.length = 0
  h.fields = {}
  h.hide = vi.fn()
  h.errorToast.mockClear()
  h.copy.mockClear()
  imageOutcome = 'load'
  // jsdom never loads images, so drive onload/onerror ourselves.
  vi.stubGlobal(
    'Image',
    class {
      set src(_v) {
        queueMicrotask(() =>
          imageOutcome === 'load' ? this.onload() : this.onerror(new Error('x'))
        )
      }
    }
  )
})

afterEach(() => {
  wrappers.forEach((w) => w.unmount())
  wrappers = []
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('QRCodeDesigner canvas lifecycle', () => {
  it('creates a canvas sized in inches * 96 and seeds a new design with the QR code', async () => {
    await mountDesigner({ width: 3, height: 2 })
    expect(canvasOf().id).toBe('fabricCanvas')
    expect(canvasOf().opts).toMatchObject({ width: 288, height: 192 })
    expect(h.images[0].opts.id).toMatch(/^qr-/)
    expect(canvasOf().add).toHaveBeenCalledWith(h.images[0])
  })

  it('logs and adds nothing when the QR image fails to load', async () => {
    imageOutcome = 'error'
    const err = vi.spyOn(console, 'error').mockImplementation(() => {})
    await mountDesigner()
    expect(canvasOf().add).not.toHaveBeenCalled()
    expect(err).toHaveBeenCalled()
  })

  it('loads the saved template when editing and skips the dummy QR', async () => {
    const data = { objects: [1] }
    await mountDesigner({ isEditing: true, defaultData: data })
    expect(canvasOf().loadFromJSON).toHaveBeenCalledWith(data, expect.any(Function))
    expect(h.images).toHaveLength(0)
  })

  it('re-applies delete controls on loaded objects except inline base64 images', async () => {
    const plain = { controls: {} }
    const dataImage = { controls: {}, src: 'data:image/png;base64,AAAA' }
    const remoteImage = { controls: {}, src: 'https://x/y.png' }
    const w = shallowMount(QRCodeDesigner, {
      props: { width: 1, height: 1, isEditing: true, defaultData: {} },
      global: { stubs: { EditorButton: stub('EditorButton') } },
    })
    wrappers.push(w)
    await settle()
    const c = canvasOf()
    c.objs.push(plain, dataImage, remoteImage)
    w.vm.loadCanvasTemplate({})
    vi.runAllTimers()
    expect(plain.controls.deleteControl).toBeDefined()
    expect(remoteImage.controls.deleteControl).toBeDefined()
    expect(dataImage.controls.deleteControl).toBeUndefined()
  })

  it('does not create a canvas when unmounted before fabric finished loading', async () => {
    const w = shallowMount(QRCodeDesigner, { props: { width: 1, height: 1 } })
    await vi.dynamicImportSettled()
    w.unmount()
    vi.runAllTimers()
    expect(h.canvases).toHaveLength(0)
  })

  it('resizes the live canvas when width or height change', async () => {
    const w = await mountDesigner()
    await w.setProps({ width: 4 })
    expect(canvasOf().setDimensions).toHaveBeenCalledWith({ width: 384 })
    await w.setProps({ height: 5 })
    expect(canvasOf().setDimensions).toHaveBeenCalledWith({ height: 480 })
    expect(canvasOf().renderAll).toHaveBeenCalledTimes(2)
  })

  it('tolerates resizing and deleting before the canvas exists', async () => {
    const w = shallowMount(QRCodeDesigner, { props: { width: 1, height: 1 } })
    await w.setProps({ width: 2, height: 2 })
    expect(() => w.vm.deleteSelected()).not.toThrow()
    wrappers.push(w)
  })

  it('returns the incoming template until the canvas exists, then the canvas JSON', async () => {
    const defaultData = { objects: ['saved'] }
    const w = shallowMount(QRCodeDesigner, { props: { width: 1, height: 1, defaultData } })
    wrappers.push(w)
    expect(w.vm.saveCanvasTemplate()).toStrictEqual(defaultData)
    await settle()
    expect(w.vm.saveCanvasTemplate()).toEqual({ objects: 1 })
  })

  it('emits change with the canvas JSON when an object is modified', async () => {
    const w = await mountDesigner()
    canvasOf().handlers['object:modified']()
    expect(w.emitted('change')[0]).toEqual([{ objects: 1 }])
  })
})

describe('QRCodeDesigner selection and deletion', () => {
  it('removes the active object and clears the selection on deleteSelected', async () => {
    const w = await mountDesigner()
    const c = canvasOf()
    c.active = { id: 'a' }
    w.vm.deleteSelected()
    expect(c.remove).toHaveBeenCalledWith(c.active)
    expect(c.discardActiveObject).toHaveBeenCalled()
  })

  it('does nothing on deleteSelected without a selection', async () => {
    const w = await mountDesigner()
    w.vm.deleteSelected()
    expect(canvasOf().remove).not.toHaveBeenCalled()
  })

  it('the delete handle on a new textbox removes that textbox', async () => {
    const w = await mountDesigner({ isEditing: true })
    await click(w, 'add_paragraph')
    const box = h.textboxes[0]
    const target = { canvas: canvasOf() }
    box.controls.deleteControl.mouseUpHandler({}, { target })
    expect(canvasOf().remove).toHaveBeenCalledWith(target)
    expect(canvasOf().requestRenderAll).toHaveBeenCalled()
  })

  it('draws the delete icon at the handle position', async () => {
    const w = await mountDesigner({ isEditing: true })
    await click(w, 'add_paragraph')
    const ctx = {
      save: vi.fn(),
      translate: vi.fn(),
      rotate: vi.fn(),
      drawImage: vi.fn(),
      restore: vi.fn(),
    }
    const ctl = h.textboxes[0].controls.deleteControl
    ctl.render.call(ctl, ctx, 10, 20, null, { angle: 30 })
    expect(ctx.translate).toHaveBeenCalledWith(10, 20)
    expect(ctx.rotate).toHaveBeenCalledWith(30)
    expect(ctx.drawImage).toHaveBeenCalledWith(expect.anything(), -8, -8, 16, 16)
  })
})

describe('QRCodeDesigner text and images', () => {
  it('adds a textbox at the default position on an empty canvas', async () => {
    const w = await mountDesigner({ isEditing: true })
    await click(w, 'add_paragraph')
    expect(h.textboxes[0].opts).toMatchObject({ left: 50, top: 50, width: 200, fontSize: 16 })
    expect(canvasOf().add).toHaveBeenCalledWith(h.textboxes[0])
  })

  it.each([
    [
      'moves right/down past existing objects',
      { left: 0, top: 0, width: 60, height: 60 },
      500,
      500,
      80,
      80,
    ],
    ['clamps to the right edge', { left: 0, top: 0, width: 400, height: 10 }, 300, 500, 100, 50],
    ['clamps to the bottom edge', { left: 0, top: 0, width: 10, height: 400 }, 500, 300, 50, 250],
    [
      'ignores objects well inside the free area',
      { left: 0, top: 0, width: 5, height: 5 },
      500,
      500,
      50,
      50,
    ],
  ])('%s', async (_n, bounds, cw, ch, left, top) => {
    const w = await mountDesigner({ isEditing: true })
    const c = canvasOf()
    c.width = cw
    c.height = ch
    c.objs.push({ getBoundingRect: () => bounds })
    await click(w, 'add_paragraph')
    expect(h.textboxes[0].opts).toMatchObject({ left, top })
  })

  it.each([
    ['bold', 'fontWeight', 'normal', 'bold'],
    ['bold', 'fontWeight', 'bold', 'normal'],
    ['italic', 'fontStyle', 'normal', 'italic'],
    ['italic', 'fontStyle', 'italic', 'normal'],
    ['underline', 'underline', false, true],
    ['underline', 'underline', true, false],
  ])('%s toggle sets %s from %s to %s', async (title, prop, from, to) => {
    const w = await mountDesigner({ isEditing: true })
    const c = canvasOf()
    c.active = { type: 'textbox', [prop]: from, set: vi.fn() }
    await click(w, title)
    expect(c.active.set).toHaveBeenCalledWith(prop, to)
    expect(c.renderAll).toHaveBeenCalled()
  })

  it.each([
    ['font size', 'FontSizePicker', 18, 'fontSize', 18],
    ['font size Default', 'FontSizePicker', 'Default', 'fontSize', 16],
    ['font family', 'FontFamilyPicker', 'Arial', 'fontFamily', 'Arial'],
    ['font family Default', 'FontFamilyPicker', 'Default', 'fontFamily', '"PT Sans", sans-serif'],
    ['color', 'ColorPicker', '#ff0000', 'fill', '#ff0000'],
  ])('%s applies %s to the selected textbox', async (_n, picker, value, prop, expected) => {
    const w = await mountDesigner({ isEditing: true })
    const c = canvasOf()
    c.active = { type: 'textbox', set: vi.fn() }
    sizeUpdate(w, picker, value)
    expect(c.active.set).toHaveBeenCalledWith(prop, expected)
  })

  it.each([
    ['no selection', null],
    ['an image selected', { type: 'image', set: vi.fn() }],
  ])('formatting is ignored with %s', async (_n, active) => {
    const w = await mountDesigner({ isEditing: true })
    const c = canvasOf()
    c.active = active
    c.renderAll.mockClear()
    for (const t of ['bold', 'italic', 'underline']) await click(w, t)
    sizeUpdate(w, 'FontSizePicker', 20)
    sizeUpdate(w, 'FontFamilyPicker', 'Arial')
    sizeUpdate(w, 'ColorPicker', '#000')
    if (active) expect(active.set).not.toHaveBeenCalled()
    expect(c.renderAll).not.toHaveBeenCalled()
  })

  it('adds the chosen image from the popover and closes it', async () => {
    const w = await mountDesigner({ isEditing: true })
    w.findComponent({ name: 'FlotoAttachment' }).vm.$emit('update:modelValue', [
      { refFileName: 'a.png' },
    ])
    await flushPromises()
    w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
    await flushPromises()
    vi.runAllTimers()
    expect(h.images[0].opts).toMatchObject({ left: 100, top: 100, scaleX: 0.5 })
    expect(canvasOf().add).toHaveBeenCalledWith(h.images[0])
    expect(canvasOf().bringObjectForward).toHaveBeenCalledWith(h.images[0])
  })

  it('submitting with no image selected adds nothing', async () => {
    const w = await mountDesigner({ isEditing: true })
    w.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
    await flushPromises()
    expect(h.images).toHaveLength(0)
  })

  it.each([
    ['a file with refFileName', [{ refFileName: 'z.png' }], true],
    ['no files', [], false],
    ['null', null, false],
    ['a file without refFileName', [{}], false],
  ])('handleChangeImage with %s', async (_n, data, adds) => {
    const w = await mountDesigner({ isEditing: true })
    w.vm.$.setupState.handleChangeImage(data)
    await flushPromises()
    expect(h.images).toHaveLength(adds ? 1 : 0)
  })
})

describe('QRCodeDesigner constraints', () => {
  const obj = (o) => ({ left: 0, top: 0, width: 50, height: 50, scaleX: 1, scaleY: 1, ...o })

  it.each([
    ['negative origin snaps to 0', { left: -5, top: -9 }, { left: 0, top: 0 }],
    [
      'overflowing right and bottom pulls back inside',
      { left: 180, top: 190 },
      { left: 150, top: 150 },
    ],
    ['scaled size counts toward overflow', { left: 150, top: 0, scaleX: 2 }, { left: 100, top: 0 }],
  ])('moving: %s', async (_n, start, expected) => {
    await mountDesigner({ isEditing: true })
    const target = obj(start)
    canvasOf().width = 200
    canvasOf().height = 200
    canvasOf().handlers['object:moving']({ target })
    expect(target).toMatchObject(expected)
  })

  it.each([
    ['grows past the right edge', { left: 150, width: 100 }, { scaleX: 0.5 }],
    ['grows past the bottom edge', { top: 150, height: 100 }, { scaleY: 0.5 }],
    ['spills over the left edge', { left: -20, width: 100 }, { scaleX: 0.8, left: 0 }],
    ['spills over the top edge', { top: -20, height: 100 }, { scaleY: 0.8, top: 0 }],
    ['shrinks below the minimum width', { width: 100, scaleX: 0.1 }, { scaleX: 0.2 }],
    ['shrinks below the minimum height', { height: 100, scaleY: 0.1 }, { scaleY: 0.2 }],
  ])('scaling: %s', async (_n, start, expected) => {
    await mountDesigner({ isEditing: true })
    const target = obj(start)
    canvasOf().width = 200
    canvasOf().height = 200
    canvasOf().handlers['object:scaling']({ target })
    expect(target).toMatchObject(expected)
  })

  it('tracks selection without throwing on created, updated and cleared events', async () => {
    await mountDesigner({ isEditing: true })
    const { handlers } = canvasOf()
    expect(() => {
      handlers['selection:created']()
      handlers['selection:updated']()
      handlers['selection:cleared']()
    }).not.toThrow()
  })
})

describe('QRCodeDesigner asset parameters', () => {
  it('lists parameters and copies the placeholder (key for built-ins, name for custom fields)', async () => {
    h.fields = {
      1: { key: 'serial', name: 'Serial', customField: false },
      2: { key: 'cf_9', name: 'Cost Centre', customField: true },
    }
    const w = await mountDesigner({ isEditing: true })
    const tags = w.findAllComponents({ name: 'MTag' })
    expect(tags.map((t) => t.text())).toEqual([
      'Serial: {#serial#}',
      'Cost Centre: {#Cost Centre#}',
    ])
    await tags[0].trigger('click')
    await tags[1].trigger('click')
    expect(h.copy.mock.calls).toEqual([['Serial: {#serial#}'], ['Cost Centre: {#Cost Centre#}']])
  })
})

// Last: doMock leaves the module registry reset for anything after it.
describe('QRCodeDesigner chunk failure', () => {
  it('shows a toast and stays canvas-less when the fabric chunk fails to load', async () => {
    vi.resetModules()
    vi.doMock('fabric', () => {
      throw new Error('chunk')
    })
    const { default: Broken } = await import('../qr-code-designer.vue')
    const w = shallowMount(Broken, { props: { width: 1, height: 1 } })
    await vi.dynamicImportSettled()
    await flushPromises()
    vi.runAllTimers()
    expect(h.errorToast).toHaveBeenCalledWith('something_went_wrong')
    expect(h.canvases).toHaveLength(0)
    w.unmount()
    vi.doUnmock('fabric')
  })
})
