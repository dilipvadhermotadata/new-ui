import { TableHeader } from '@tiptap/extension-table-header'
import { cellAttributes, renderCell } from './tableCellShared.js'

export const TableHeaderExt = TableHeader.extend({
  name: 'tableHeader',

  addAttributes() {
    return { ...this.parent?.(), ...cellAttributes }
  },

  parseHTML() {
    return [{ tag: 'th' }]
  },

  renderHTML({ HTMLAttributes }) {
    return renderCell('th', this.options, HTMLAttributes)
  },
})
