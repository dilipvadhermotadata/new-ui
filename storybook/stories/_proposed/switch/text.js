// Plain text of a slot's vnodes (for props that take a string, e.g. a title).
const text = (nodes) =>
  (nodes || [])
    .map((n) => (typeof n === 'string' ? n : typeof n?.children === 'string' ? n.children : Array.isArray(n?.children) ? text(n.children) : ''))
    .join('')

export const slotText = (slot) => (slot ? text(slot()).trim() : '')
