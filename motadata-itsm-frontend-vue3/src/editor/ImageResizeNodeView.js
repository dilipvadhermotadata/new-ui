// Inline images are aligned by making them block + auto margins, so the same
// styling persists in the serialized HTML (see CustomImage.renderHTML) and in
// any read-only render. `data-align` only carries the value for round-tripping.
export const imageAlignStyle = (align) =>
  align === 'center'
    ? 'display:block;margin-left:auto;margin-right:auto'
    : align === 'right'
      ? 'display:block;margin-left:auto;margin-right:0'
      : ''

// Keep decorative inline styles from imported/pasted images (border-radius,
// border, box-shadow, …) but drop display / horizontal margins — those are
// owned by the align logic, so stripping them keeps serialized style stable
// across edits. Vertical margins are left intact; alignment never touches them.
export const cleanDecorativeStyle = (raw) => {
  if (!raw) return null
  const cleaned = raw
    .split(';')
    .map((d) => d.trim())
    .filter((d) => d && !/^(display|margin-left|margin-right)\s*:/i.test(d))
    .join(';')
  return cleaned || null
}

/**
 * TipTap node view for images with:
 * - Resize handles on single click (when editor is editable)
 * - Double-click to open image preview
 *
 * Usage:
 *   addNodeView() {
 *     return createImageNodeView({ onPreview: (src) => ... });
 *   }
 */
export function createImageNodeView({ onPreview } = {}) {
  return ({ node, view, getPos, editor }) => {
    let currentNode = node

    // -- DOM --
    const wrapper = document.createElement('span')
    wrapper.className = 'image-view--inline image-view'
    wrapper.style.display = 'inline-block'
    wrapper.style.position = 'relative'
    wrapper.style.lineHeight = '0'
    wrapper.style.maxWidth = '100%'

    const img = document.createElement('img')
    img.draggable = false

    const applyAttrs = (attrs) => {
      img.src = attrs.src || ''
      img.alt = attrs.alt || ''
      img.className = 'image-view__body__image'
      if (attrs.title) img.title = attrs.title
      else img.removeAttribute('title')

      // Decorative styles first (border-radius etc.), then re-assert the
      // functional ones so they aren't wiped when this runs on update().
      img.style.cssText = attrs.style || ''
      img.style.maxWidth = '100%'
      img.style.display = 'block'
      img.style.cursor = 'pointer'

      if (attrs.width) {
        img.style.width = typeof attrs.width === 'number' ? `${attrs.width}px` : attrs.width
      } else {
        img.style.width = ''
      }
      if (attrs.height) {
        img.style.height = typeof attrs.height === 'number' ? `${attrs.height}px` : attrs.height
      } else {
        img.style.height = ''
      }

      // Reflect alignment while editing. The wrapper is shrink-to-fit, so we
      // center/right it within the paragraph via block + auto margins.
      if (attrs.align === 'center' || attrs.align === 'right') {
        wrapper.style.display = 'block'
        wrapper.style.width = 'fit-content'
        wrapper.style.marginLeft = 'auto'
        wrapper.style.marginRight = attrs.align === 'center' ? 'auto' : '0'
      } else {
        wrapper.style.display = 'inline-block'
        wrapper.style.width = ''
        wrapper.style.marginLeft = ''
        wrapper.style.marginRight = ''
      }
    }

    applyAttrs(node.attrs)
    wrapper.appendChild(img)

    // -- Resize Handles --
    const handles = []
    const corners = [
      { key: 'nw', top: '-4px', left: '-4px', cursor: 'nw-resize' },
      { key: 'ne', top: '-4px', right: '-4px', cursor: 'ne-resize' },
      { key: 'sw', bottom: '-4px', left: '-4px', cursor: 'sw-resize' },
      { key: 'se', bottom: '-4px', right: '-4px', cursor: 'se-resize' },
    ]

    corners.forEach(({ key, cursor, ...pos }) => {
      const handle = document.createElement('div')
      handle.className = `image-resize-handle handle-${key}`
      Object.assign(handle.style, {
        position: 'absolute',
        width: '8px',
        height: '8px',
        background: 'var(--primary)',
        border: '1px solid var(--page-background-color)',
        borderRadius: '2px',
        zIndex: '10',
        display: 'none',
        cursor,
        ...pos,
      })
      handle.addEventListener('mousedown', (e) => onResizeStart(e, key))
      wrapper.appendChild(handle)
      handles.push(handle)
    })

    const showHandles = () => {
      if (!editor.isEditable) return
      handles.forEach((h) => (h.style.display = 'block'))
      wrapper.style.outline = '2px solid var(--primary)'
      wrapper.style.outlineOffset = '2px'
    }

    const hideHandles = () => {
      handles.forEach((h) => (h.style.display = 'none'))
      wrapper.style.outline = ''
      wrapper.style.outlineOffset = ''
    }

    // -- Resize --
    function onResizeStart(e, corner) {
      e.preventDefault()
      e.stopPropagation()

      const startX = e.clientX
      const startW = img.offsetWidth
      const startH = img.offsetHeight
      const ratio = startW / (startH || 1)

      const onMove = (ev) => {
        let dx = ev.clientX - startX
        if (corner === 'nw' || corner === 'sw') dx = -dx
        const newW = Math.max(50, startW + dx)
        const newH = Math.round(newW / ratio)
        img.style.width = `${newW}px`
        img.style.height = `${newH}px`
      }

      const onUp = () => {
        document.removeEventListener('mousemove', onMove)
        document.removeEventListener('mouseup', onUp)
        commitSize()
      }

      document.addEventListener('mousemove', onMove)
      document.addEventListener('mouseup', onUp)
    }

    function commitSize() {
      if (typeof getPos !== 'function') return
      const pos = getPos()
      if (pos == null) return

      const newW = Math.round(img.offsetWidth)
      const newH = Math.round(img.offsetHeight)

      view.dispatch(
        view.state.tr.setNodeMarkup(pos, undefined, {
          ...currentNode.attrs,
          width: newW,
          height: newH,
        })
      )
    }

    // -- Double-click: open preview --
    img.addEventListener('dblclick', (e) => {
      e.preventDefault()
      e.stopPropagation()
      if (typeof onPreview === 'function' && img.src) {
        onPreview(img.src)
      }
    })

    // -- TipTap NodeView interface --
    return {
      dom: wrapper,

      // Called by tiptap when this node gets a NodeSelection
      selectNode() {
        showHandles()
      },

      // Called by tiptap when selection moves away
      deselectNode() {
        hideHandles()
      },

      update(updatedNode) {
        if (updatedNode.type.name !== 'image') return false
        currentNode = updatedNode
        applyAttrs(updatedNode.attrs)
        return true
      },

      ignoreMutation() {
        return true
      },

      stopEvent(event) {
        // Prevent ProseMirror from handling dblclick (we open preview)
        if (event.type === 'dblclick') return true
        // Prevent ProseMirror from handling mousedown on resize handles
        if (event.type === 'mousedown' && event.target.classList?.contains('image-resize-handle')) {
          return true
        }
        return false
      },

      destroy() {
        // no external listeners to clean up
      },
    }
  }
}
