import { TableCell } from '@tiptap/extension-table-cell'
import { cellAttributes, renderCell } from './tableCellShared.js'

export const TableCellExt = TableCell.extend({
  name: 'tableCell',

  addAttributes() {
    return { ...this.parent?.(), ...cellAttributes }
  },

  parseHTML() {
    return [{ tag: 'td' }]
  },

  renderHTML({ HTMLAttributes }) {
    return renderCell('td', this.options, HTMLAttributes)
  },
})
