import { Extension } from '@tiptap/core'
import { Plugin, PluginKey } from 'prosemirror-state'
import { buildImageUrlFromRefFileName } from '@/data/attachment'

const DEFAULT_IMAGE_WIDTH = 200

/**
 * TipTap extension that handles image paste and drop: uploads the file
 * and inserts an image node with the uploaded URL (same as Vue 2 ImageUpload plugin).
 */
export const ImagePasteDropExtension = Extension.create({
  name: 'imagePasteDrop',

  addOptions() {
    return {
      /** (file: File) => Promise<{ refFileName: string }> */
      uploader: null,
    }
  },

  addProseMirrorPlugins() {
    const uploader = this.options.uploader
    const key = new PluginKey(this.name)

    return [
      new Plugin({
        key,
        props: {
          handlePaste(view, event) {
            const items = event.clipboardData?.items
            if (!items?.length) return false
            const imageItem = Array.from(items).find(
              (item) => item.kind === 'file' && item.type.indexOf('image') >= 0
            )
            if (!imageItem) return false

            const file = imageItem.getAsFile()
            if (!file) return false

            event.preventDefault()
            const { schema } = view.state

            if (uploader) {
              uploader(file)
                .then((res) => {
                  const src = buildImageUrlFromRefFileName(res.refFileName)
                  const node = schema.nodes.image.create({ src, width: DEFAULT_IMAGE_WIDTH })
                  const tr = view.state.tr.replaceSelectionWith(node)
                  view.dispatch(tr)
                })
                .catch(() => {})
              return true
            }

            const reader = new FileReader()
            reader.onload = (e) => {
              const node = schema.nodes.image.create({
                src: e.target?.result ?? '',
                width: DEFAULT_IMAGE_WIDTH,
              })
              const tr = view.state.tr.replaceSelectionWith(node)
              view.dispatch(tr)
            }
            reader.readAsDataURL(file)
            return true
          },

          handleDOMEvents: {
            drop(view, event) {
              const files = event.dataTransfer?.files
              if (!files?.length) return

              const imageFiles = Array.from(files).filter((file) => /image\/.*/i.test(file.type))
              if (!imageFiles.length) return

              event.preventDefault()
              const { schema } = view.state
              const coordinates = view.posAtCoords({
                left: event.clientX,
                top: event.clientY,
              })
              const pos = coordinates != null ? coordinates.pos : view.state.selection.from

              if (uploader) {
                Promise.all(imageFiles.map((file) => uploader(file)))
                  .then((results) => {
                    let tr = view.state.tr
                    let curPos = pos
                    results.forEach((res) => {
                      const src = buildImageUrlFromRefFileName(res.refFileName)
                      const node = schema.nodes.image.create({ src, width: DEFAULT_IMAGE_WIDTH })
                      tr = tr.insert(curPos, node)
                      curPos += node.nodeSize
                    })
                    view.dispatch(tr)
                  })
                  .catch(() => {})
              } else {
                const readAsDataURL = (file) =>
                  new Promise((resolve, reject) => {
                    const reader = new FileReader()
                    reader.onload = (e) => resolve(e.target?.result ?? '')
                    reader.onerror = reject
                    reader.readAsDataURL(file)
                  })
                Promise.all(imageFiles.map(readAsDataURL))
                  .then((dataUrls) => {
                    let tr = view.state.tr
                    let curPos = pos
                    dataUrls.forEach((src) => {
                      const node = schema.nodes.image.create({ src, width: DEFAULT_IMAGE_WIDTH })
                      tr = tr.insert(curPos, node)
                      curPos += node.nodeSize
                    })
                    view.dispatch(tr)
                  })
                  .catch(() => {})
              }
              return true
            },
          },
        },
      }),
    ]
  },
})
