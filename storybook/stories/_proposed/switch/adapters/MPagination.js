// <MPagination> → <DsPagination>. Keeps v-model (page), v-model:pageSize and the
// change / showSizeChange events. hideOnSinglePage is kept (product default: on).
import { h } from 'vue'
import DsPagination from '../../DsPagination.vue'

/** Call a listener whether the template wrote @update:modelValue or @update:model-value. */
const call = (p, ev, ...a) => {
  const kebab = ev.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase())
  for (const k of new Set([`on${ev[0].toUpperCase()}${ev.slice(1)}`, `on${kebab[0].toUpperCase()}${kebab.slice(1)}`])) {
    const f = p[k]
    if (Array.isArray(f)) f.forEach((fn) => fn(...a))
    else f?.(...a)
  }
}

export default (p, _slots, { bool }) => {
  const total = Number(p.total || 0)
  const size = Number(p.pageSize || p.defaultPageSize || 10)
  const hideOnSingle = p.hideOnSinglePage === undefined ? true : bool(p.hideOnSinglePage)
  if (hideOnSingle && total <= size) return null
  const showSizes = p.showSizeChanger === undefined ? true : bool(p.showSizeChanger)
  return h(DsPagination, {
    page: Number(p.modelValue || p.defaultValue || 1),
    pageSize: size,
    total,
    pageSizes: showSizes ? (p.pageSizeOptions || ['10', '25', '50', '100']).map(Number) : [],
    size: p.size === 'small' ? 'sm' : 'md',
    class: p.class,
    style: p.style,
    'onUpdate:page': (v) => call(p, 'update:modelValue', v),
    'onUpdate:pageSize': (v) => {
      call(p, 'update:pageSize', v)
      call(p, 'showSizeChange', 1, v)
    },
    onChange: (page, ps) => call(p, 'change', page, ps),
  })
}
