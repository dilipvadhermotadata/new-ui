import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createImageNodeView } from '../ImageResizeNodeView.js'

describe('createImageNodeView', () => {
  it('is a function', () => {
    expect(typeof createImageNodeView).toBe('function')
  })

  it('returns a function when called', () => {
    const factory = createImageNodeView()
    expect(typeof factory).toBe('function')
  })

  it('returns a function when called with onPreview', () => {
    const factory = createImageNodeView({ onPreview: vi.fn() })
    expect(typeof factory).toBe('function')
  })

  describe('node view factory', () => {
    let nodeView
    let mockNode
    let mockView
    let mockEditor
    let getPos

    beforeEach(() => {
      mockNode = {
        attrs: {
          src: 'https://example.com/img.png',
          alt: 'test image',
          title: 'My Image',
          width: 200,
          height: 100,
        },
        type: { name: 'image' },
      }

      mockView = {
        state: {
          tr: {
            setNodeMarkup: vi.fn().mockReturnThis(),
            replaceSelectionWith: vi.fn().mockReturnThis(),
          },
          selection: { from: 0 },
        },
        dispatch: vi.fn(),
      }

      mockEditor = {
        isEditable: true,
      }

      getPos = vi.fn(() => 5)

      const factory = createImageNodeView({ onPreview: vi.fn() })
      nodeView = factory({ node: mockNode, view: mockView, getPos, editor: mockEditor })
    })

    it('returns an object with dom property', () => {
      expect(nodeView.dom).toBeDefined()
    })

    it('dom is a span element', () => {
      expect(nodeView.dom.tagName).toBe('SPAN')
    })

    it('dom has image-view class', () => {
      expect(nodeView.dom.className).toContain('image-view')
    })

    it('dom contains an img element', () => {
      const img = nodeView.dom.querySelector('img')
      expect(img).toBeTruthy()
    })

    it('img src is set from node attrs', () => {
      const img = nodeView.dom.querySelector('img')
      expect(img.src).toContain('img.png')
    })

    it('img alt is set from node attrs', () => {
      const img = nodeView.dom.querySelector('img')
      expect(img.alt).toBe('test image')
    })

    it('img has image-view__body__image class', () => {
      const img = nodeView.dom.querySelector('img')
      expect(img.className).toContain('image-view__body__image')
    })

    it('img is not draggable', () => {
      const img = nodeView.dom.querySelector('img')
      expect(img.draggable).toBe(false)
    })

    it('img width is set as px string when number', () => {
      const img = nodeView.dom.querySelector('img')
      expect(img.style.width).toBe('200px')
    })

    it('img title is set when provided', () => {
      const img = nodeView.dom.querySelector('img')
      expect(img.title).toBe('My Image')
    })

    it('creates 4 resize handles', () => {
      const handles = nodeView.dom.querySelectorAll('.image-resize-handle')
      expect(handles.length).toBe(4)
    })

    it('resize handles are initially hidden', () => {
      const handles = nodeView.dom.querySelectorAll('.image-resize-handle')
      handles.forEach((h) => {
        expect(h.style.display).toBe('none')
      })
    })

    it('has nw, ne, sw, se handles', () => {
      expect(nodeView.dom.querySelector('.handle-nw')).toBeTruthy()
      expect(nodeView.dom.querySelector('.handle-ne')).toBeTruthy()
      expect(nodeView.dom.querySelector('.handle-sw')).toBeTruthy()
      expect(nodeView.dom.querySelector('.handle-se')).toBeTruthy()
    })

    it('returns object with selectNode method', () => {
      expect(typeof nodeView.selectNode).toBe('function')
    })

    it('returns object with deselectNode method', () => {
      expect(typeof nodeView.deselectNode).toBe('function')
    })

    it('returns object with update method', () => {
      expect(typeof nodeView.update).toBe('function')
    })

    it('returns object with ignoreMutation method', () => {
      expect(typeof nodeView.ignoreMutation).toBe('function')
    })

    it('returns object with stopEvent method', () => {
      expect(typeof nodeView.stopEvent).toBe('function')
    })

    it('returns object with destroy method', () => {
      expect(typeof nodeView.destroy).toBe('function')
    })

    describe('selectNode', () => {
      it('shows handles when editor is editable', () => {
        mockEditor.isEditable = true
        nodeView.selectNode()
        const handles = nodeView.dom.querySelectorAll('.image-resize-handle')
        handles.forEach((h) => {
          expect(h.style.display).toBe('block')
        })
      })

      it('does not show handles when editor is not editable', () => {
        mockEditor.isEditable = false
        nodeView.selectNode()
        const handles = nodeView.dom.querySelectorAll('.image-resize-handle')
        handles.forEach((h) => {
          expect(h.style.display).toBe('none')
        })
      })

      it('sets outline on wrapper when editable', () => {
        mockEditor.isEditable = true
        nodeView.selectNode()
        expect(nodeView.dom.style.outline).toContain('var(--primary)')
      })
    })

    describe('deselectNode', () => {
      it('hides handles', () => {
        mockEditor.isEditable = true
        nodeView.selectNode()
        nodeView.deselectNode()
        const handles = nodeView.dom.querySelectorAll('.image-resize-handle')
        handles.forEach((h) => {
          expect(h.style.display).toBe('none')
        })
      })

      it('clears outline on wrapper', () => {
        mockEditor.isEditable = true
        nodeView.selectNode()
        nodeView.deselectNode()
        expect(nodeView.dom.style.outline).toBe('')
      })
    })

    describe('update', () => {
      it('returns false when updated node is not an image', () => {
        const result = nodeView.update({ type: { name: 'paragraph' }, attrs: {} })
        expect(result).toBe(false)
      })

      it('returns true when updated node is an image', () => {
        const updatedNode = {
          type: { name: 'image' },
          attrs: { src: 'https://example.com/new.png', alt: 'new', width: 300 },
        }
        const result = nodeView.update(updatedNode)
        expect(result).toBe(true)
      })

      it('updates img src on valid update', () => {
        const updatedNode = {
          type: { name: 'image' },
          attrs: { src: 'https://example.com/new.png', alt: 'new', width: 300 },
        }
        nodeView.update(updatedNode)
        const img = nodeView.dom.querySelector('img')
        expect(img.src).toContain('new.png')
      })

      it('clears width when attrs.width is falsy', () => {
        const updatedNode = {
          type: { name: 'image' },
          attrs: { src: 'https://example.com/x.png', alt: '', width: null, height: null },
        }
        nodeView.update(updatedNode)
        const img = nodeView.dom.querySelector('img')
        expect(img.style.width).toBe('')
      })
    })

    describe('ignoreMutation', () => {
      it('returns true always', () => {
        expect(nodeView.ignoreMutation()).toBe(true)
      })
    })

    describe('stopEvent', () => {
      it('returns true for dblclick events', () => {
        expect(nodeView.stopEvent({ type: 'dblclick' })).toBe(true)
      })

      it('returns true for mousedown on resize handle', () => {
        const handle = nodeView.dom.querySelector('.image-resize-handle')
        expect(nodeView.stopEvent({ type: 'mousedown', target: handle })).toBe(true)
      })

      it('returns false for other events', () => {
        expect(nodeView.stopEvent({ type: 'click', target: nodeView.dom })).toBe(false)
      })

      it('returns false for mousedown on non-handle target', () => {
        const img = nodeView.dom.querySelector('img')
        expect(nodeView.stopEvent({ type: 'mousedown', target: img })).toBe(false)
      })
    })

    describe('destroy', () => {
      it('can be called without error', () => {
        expect(() => nodeView.destroy()).not.toThrow()
      })
    })
  })

  describe('node view with no title attr', () => {
    it('removes title attribute when title is falsy', () => {
      const node = {
        attrs: { src: 'https://x.com/img.png', alt: '', title: null, width: null, height: null },
        type: { name: 'image' },
      }
      const factory = createImageNodeView()
      const nv = factory({ node, view: {}, getPos: vi.fn(), editor: { isEditable: true } })
      const img = nv.dom.querySelector('img')
      expect(img.getAttribute('title')).toBeNull()
    })
  })

  describe('node view with string width attr', () => {
    it('sets width as-is when width is a string', () => {
      const node = {
        attrs: { src: 'https://x.com/img.png', alt: '', title: null, width: '50%', height: null },
        type: { name: 'image' },
      }
      const factory = createImageNodeView()
      const nv = factory({ node, view: {}, getPos: vi.fn(), editor: { isEditable: true } })
      const img = nv.dom.querySelector('img')
      expect(img.style.width).toBe('50%')
    })
  })

  describe('dblclick on image', () => {
    it('calls onPreview with img src on dblclick', () => {
      const onPreview = vi.fn()
      const node = {
        attrs: { src: 'https://example.com/pic.png', alt: '', title: null, width: 200, height: 100 },
        type: { name: 'image' },
      }
      const factory = createImageNodeView({ onPreview })
      const nv = factory({ node, view: {}, getPos: vi.fn(), editor: { isEditable: true } })
      const img = nv.dom.querySelector('img')

      const event = new MouseEvent('dblclick', { bubbles: true })
      img.dispatchEvent(event)
      expect(onPreview).toHaveBeenCalledWith(expect.stringContaining('pic.png'))
    })

    it('does not call onPreview when onPreview is not provided', () => {
      const node = {
        attrs: { src: 'https://example.com/pic.png', alt: '', title: null, width: 200, height: 100 },
        type: { name: 'image' },
      }
      const factory = createImageNodeView()
      const nv = factory({ node, view: {}, getPos: vi.fn(), editor: { isEditable: true } })
      const img = nv.dom.querySelector('img')
      const event = new MouseEvent('dblclick', { bubbles: true })
      expect(() => img.dispatchEvent(event)).not.toThrow()
    })
  })
})
