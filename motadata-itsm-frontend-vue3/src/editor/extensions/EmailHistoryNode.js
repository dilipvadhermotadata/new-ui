import { Node } from '@tiptap/core'

/**
 * Atom block node that acts as a sentinel for progressive history injection.
 *
 * atom:true means ProseMirror treats this as a single indivisible unit with
 * zero DOM overhead. It sits at the boundary between the composing area and
 * the not-yet-injected history blocks.
 *
 * renderHTML emits a tiny div that emitModelValue() in rich-editor.vue finds
 * and replaces with the remaining uninjected blocks before emitting
 * update:modelValue, so the parent always receives complete content.
 */
export const HISTORY_SENTINEL_RE = /<div\s+data-type="email-history"[^>]*>\s*<\/div>/i

export const EmailHistoryNode = Node.create({
  name: 'emailHistory',
  group: 'block',
  atom: true,
  draggable: false,
  selectable: true,

  parseHTML() {
    return [{ tag: 'div[data-type="email-history"]' }]
  },

  renderHTML() {
    return ['div', { 'data-type': 'email-history' }]
  },
})
