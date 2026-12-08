import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@tiptap/core', () => ({
  Extension: {
    create: vi.fn((config) => ({ ...config, _created: true })),
  },
}))

vi.mock('prosemirror-state', () => ({
  Plugin: vi.fn(function (config) {
    return config
  }),
  PluginKey: vi.fn(function (name) {
    this.name = name
    return this
  }),
}))

vi.mock('@/data/attachment', () => ({
  buildImageUrlFromRefFileName: vi.fn((name) => `https://example.com/${name}`),
}))

import { ImagePasteDropExtension } from '../ImagePasteDropExtension.js'

describe('ImagePasteDropExtension', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('is defined and exported', () => {
    expect(ImagePasteDropExtension).toBeDefined()
  })

  it('has _created marker from Extension.create', () => {
    expect(ImagePasteDropExtension._created).toBe(true)
  })

  it('has name set to imagePasteDrop', () => {
    expect(ImagePasteDropExtension.name).toBe('imagePasteDrop')
  })

  describe('addOptions', () => {
    it('returns default options with uploader null', () => {
      const options = ImagePasteDropExtension.addOptions()
      expect(options).toEqual({ uploader: null })
    })

    it('uploader defaults to null', () => {
      const options = ImagePasteDropExtension.addOptions()
      expect(options.uploader).toBeNull()
    })
  })

  describe('addProseMirrorPlugins', () => {
    it('returns an array with one plugin', () => {
      const mockThis = { options: { uploader: null }, name: 'imagePasteDrop' }
      const plugins = ImagePasteDropExtension.addProseMirrorPlugins.call(mockThis)
      expect(Array.isArray(plugins)).toBe(true)
      expect(plugins).toHaveLength(1)
    })

    it('plugin has a key created with PluginKey', async () => {
      const { PluginKey } = await import('prosemirror-state')
      const mockThis = { options: { uploader: null }, name: 'imagePasteDrop' }
      ImagePasteDropExtension.addProseMirrorPlugins.call(mockThis)
      expect(PluginKey).toHaveBeenCalledWith('imagePasteDrop')
    })

    it('plugin has props with handlePaste function', () => {
      const mockThis = { options: { uploader: null }, name: 'imagePasteDrop' }
      const plugins = ImagePasteDropExtension.addProseMirrorPlugins.call(mockThis)
      expect(typeof plugins[0].props.handlePaste).toBe('function')
    })

    it('plugin has props with handleDOMEvents.drop function', () => {
      const mockThis = { options: { uploader: null }, name: 'imagePasteDrop' }
      const plugins = ImagePasteDropExtension.addProseMirrorPlugins.call(mockThis)
      expect(typeof plugins[0].props.handleDOMEvents.drop).toBe('function')
    })

    describe('handlePaste', () => {
      let handlePaste
      const makeView = () => ({
        state: {
          schema: {
            nodes: {
              image: {
                create: vi.fn((attrs) => ({ attrs, nodeSize: 1 })),
              },
            },
          },
          tr: {
            replaceSelectionWith: vi.fn().mockReturnThis(),
          },
          selection: { from: 0 },
        },
        dispatch: vi.fn(),
      })

      beforeEach(() => {
        const mockThis = { options: { uploader: null }, name: 'imagePasteDrop' }
        const plugins = ImagePasteDropExtension.addProseMirrorPlugins.call(mockThis)
        handlePaste = plugins[0].props.handlePaste
      })

      it('returns false when clipboardData has no items', () => {
        const view = makeView()
        const event = { clipboardData: { items: [] } }
        expect(handlePaste(view, event)).toBe(false)
      })

      it('returns false when clipboardData is null', () => {
        const view = makeView()
        const event = { clipboardData: null }
        expect(handlePaste(view, event)).toBe(false)
      })

      it('returns false when no image item in clipboard', () => {
        const view = makeView()
        const event = {
          clipboardData: {
            items: [{ kind: 'string', type: 'text/plain' }],
          },
        }
        expect(handlePaste(view, event)).toBe(false)
      })

      it('returns true when image item found and no uploader', () => {
        const mockFile = new File([''], 'image.png', { type: 'image/png' })
        const imageItem = {
          kind: 'file',
          type: 'image/png',
          getAsFile: vi.fn(() => mockFile),
        }
        const view = makeView()
        const event = {
          clipboardData: { items: [imageItem] },
          preventDefault: vi.fn(),
        }

        // Mock FileReader as a proper constructor
        function MockFileReader() {
          this.onload = null
          this.readAsDataURL = vi.fn(function () {
            if (this.onload) {
              this.onload({ target: { result: 'data:image/png;base64,abc' } })
            }
          })
        }
        vi.stubGlobal('FileReader', MockFileReader)

        const result = handlePaste(view, event)
        expect(result).toBe(true)
        expect(event.preventDefault).toHaveBeenCalled()
      })

      it('calls uploader when uploader is provided', async () => {
        const mockFile = new File([''], 'image.png', { type: 'image/png' })
        const imageItem = {
          kind: 'file',
          type: 'image/png',
          getAsFile: vi.fn(() => mockFile),
        }
        const uploader = vi.fn().mockResolvedValue({ refFileName: 'uploaded.png' })
        const mockThis = { options: { uploader }, name: 'imagePasteDrop' }
        const plugins = ImagePasteDropExtension.addProseMirrorPlugins.call(mockThis)
        const pasteWithUploader = plugins[0].props.handlePaste

        const view = makeView()
        const event = {
          clipboardData: { items: [imageItem] },
          preventDefault: vi.fn(),
        }

        pasteWithUploader(view, event)
        expect(uploader).toHaveBeenCalledWith(mockFile)
      })
    })

    describe('handleDOMEvents.drop', () => {
      let dropHandler

      beforeEach(() => {
        const mockThis = { options: { uploader: null }, name: 'imagePasteDrop' }
        const plugins = ImagePasteDropExtension.addProseMirrorPlugins.call(mockThis)
        dropHandler = plugins[0].props.handleDOMEvents.drop
      })

      const makeView = () => ({
        state: {
          schema: {
            nodes: {
              image: {
                create: vi.fn((attrs) => ({ attrs, nodeSize: 1 })),
              },
            },
          },
          tr: {
            insert: vi.fn().mockReturnThis(),
          },
          selection: { from: 0 },
        },
        dispatch: vi.fn(),
        posAtCoords: vi.fn(() => ({ pos: 5 })),
      })

      it('returns undefined when no files in dataTransfer', () => {
        const view = makeView()
        const event = { dataTransfer: { files: [] } }
        const result = dropHandler(view, event)
        expect(result).toBeUndefined()
      })

      it('returns undefined when dataTransfer is null', () => {
        const view = makeView()
        const event = { dataTransfer: null }
        const result = dropHandler(view, event)
        expect(result).toBeUndefined()
      })

      it('returns undefined when no image files', () => {
        const view = makeView()
        const pdfFile = new File([''], 'doc.pdf', { type: 'application/pdf' })
        const event = {
          dataTransfer: { files: [pdfFile] },
        }
        const result = dropHandler(view, event)
        expect(result).toBeUndefined()
      })

      it('returns true and calls preventDefault when image files dropped', () => {
        const imgFile = new File([''], 'photo.jpg', { type: 'image/jpeg' })
        const view = makeView()
        const event = {
          dataTransfer: { files: [imgFile] },
          preventDefault: vi.fn(),
          clientX: 100,
          clientY: 200,
        }

        function MockFileReader() {
          this.onload = null
          this.onerror = null
          this.readAsDataURL = vi.fn(function () {
            if (this.onload) {
              this.onload({ target: { result: 'data:image/jpeg;base64,abc' } })
            }
          })
        }
        vi.stubGlobal('FileReader', MockFileReader)

        const result = dropHandler(view, event)
        expect(result).toBe(true)
        expect(event.preventDefault).toHaveBeenCalled()
      })

      it('calls uploader for each image when uploader is provided', () => {
        const imgFile = new File([''], 'photo.jpg', { type: 'image/jpeg' })
        const uploader = vi.fn().mockResolvedValue({ refFileName: 'uploaded.jpg' })
        const mockThis = { options: { uploader }, name: 'imagePasteDrop' }
        const plugins = ImagePasteDropExtension.addProseMirrorPlugins.call(mockThis)
        const dropWithUploader = plugins[0].props.handleDOMEvents.drop

        const view = makeView()
        const event = {
          dataTransfer: { files: [imgFile] },
          preventDefault: vi.fn(),
          clientX: 100,
          clientY: 200,
        }

        dropWithUploader(view, event)
        expect(uploader).toHaveBeenCalledWith(imgFile)
      })
    })
  })
})
