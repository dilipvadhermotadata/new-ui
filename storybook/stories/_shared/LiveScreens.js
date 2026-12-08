/**
 * "Where it is used in the product": every live product screen that shows a
 * component, from stories/_shared/screens.json (npm run screens). Each screen
 * opens the running product in a new tab (base address: product-url.js).
 *
 *   h(LiveScreens, { name: 'MButton' })
 */
import { h, defineComponent, ref, computed } from 'vue'
import screens from './screens.json'
import { productBase, productUrl, setProductBase, DEFAULT } from './product-url'

const CSS = `
.ls { margin-top: 14px; border: 1px solid var(--border-color); border-radius: 8px; background: var(--page-background-color); }
.ls > summary { cursor: pointer; padding: 10px 14px; font-size: 13px; display: flex; gap: 10px; align-items: baseline; flex-wrap: wrap; list-style: none; }
.ls > summary::-webkit-details-marker { display: none; }
.ls > summary::before { content: '▸'; color: var(--neutral-regular); }
.ls[open] > summary::before { content: '▾'; }
.ls-title { font-weight: 600; color: var(--page-text-color); }
.ls-meta { color: var(--neutral-regular); font-size: 12px; }
.ls-body { padding: 0 14px 12px; }
.ls-bar { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; margin-bottom: 10px; font-size: 12px; color: var(--neutral-regular); }
.ls-bar input { height: 28px; padding: 0 8px; border: 1px solid var(--border-color-input, var(--border-color)); border-radius: 4px; font-size: 12px; background: var(--page-background-color); color: var(--page-text-color); }
.ls-bar button, .ls-more { height: 28px; padding: 0 10px; border: 1px solid var(--border-color); border-radius: 4px; background: var(--page-background-color); color: var(--page-text-color); font-size: 12px; cursor: pointer; }
.ls-group { margin-top: 10px; }
.ls-group-head { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; color: var(--neutral-regular); margin-bottom: 4px; }
.ls-row { display: grid; grid-template-columns: minmax(180px, 1.2fr) minmax(200px, 1.4fr) minmax(160px, 1fr); gap: 10px; padding: 5px 0; border-top: 1px solid var(--border-color); font-size: 12px; align-items: baseline; }
.ls-row a { color: var(--page-link-color); text-decoration: none; word-break: break-all; }
.ls-row a:hover { text-decoration: underline; }
.ls-path { font-family: ui-monospace, Consolas, monospace; color: var(--neutral-regular); word-break: break-all; }
.ls-where { color: var(--neutral-regular); }
.ls-where b { color: var(--page-text-color); font-weight: 500; }
.ls-pill { display: inline-block; padding: 0 6px; border-radius: 9px; font-size: 11px; line-height: 18px; background: var(--neutral-lightest); color: var(--neutral-regular); }
.ls-pill--direct { background: color-mix(in srgb, var(--green-600, #16a34a) 12%, transparent); color: var(--green-600, #16a34a); }
`
let styled = false
const ensureStyle = () => {
  if (styled || typeof document === 'undefined') return
  const s = document.createElement('style')
  s.textContent = CSS
  document.head.appendChild(s)
  styled = true
}

const MODULE_LABEL = (m) => (m === 'app' ? 'App shell' : m === 'other' ? 'Other' : m.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()))
const STEP = 12

/** Screens for one component: [{ r: route, in, depth }], nearest first. */
export const screensFor = (name) => (screens.components[name] || []).map(([ri, inName, depth]) => ({ r: screens.routes[ri], in: inName, depth }))
export const screenCount = (name) => (screens.components[name] || []).length

export const LiveScreens = defineComponent({
  name: 'LiveScreens',
  props: { name: { type: String, required: true } },
  setup(props) {
    ensureStyle()
    const q = ref('')
    const shown = ref(STEP)
    const editing = ref(false)
    const draft = ref('')
    const all = computed(() => screensFor(props.name))
    const filtered = computed(() => {
      const s = q.value.trim().toLowerCase()
      return s ? all.value.filter((x) => `${x.r.title} ${x.r.path} ${x.r.module} ${x.in || ''}`.toLowerCase().includes(s)) : all.value
    })
    return () => {
      const list = all.value
      const unreachable = screens.unreachable.find((u) => u.name === props.name)
      if (!list.length) {
        return h('div', { class: 'ls', style: 'padding:10px 14px;font-size:12px;color:var(--neutral-regular)' },
          unreachable
            ? [h('b', { style: 'color:var(--page-text-color)' }, 'Not on any live screen. '), `It is only used in ${unreachable.files.join(', ')}, which no screen loads.`]
            : 'Not used on any live product screen.')
      }
      const direct = list.filter((x) => x.depth === 0).length
      const rows = filtered.value.slice(0, shown.value)
      const groups = new Map()
      for (const x of rows) { const k = x.r.module; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(x) }
      const base = productBase.value
      const link = (path, label) => h('a', { href: productUrl(path), target: '_blank', rel: 'noopener' }, label)

      return h('details', { class: 'ls', open: true }, [
        h('summary', null, [
          h('span', { class: 'ls-title' }, `Where it is used in the product: ${list.length} screen${list.length === 1 ? '' : 's'}`),
          h('span', { class: 'ls-meta' }, `${direct} directly on the page, ${list.length - direct} inside another component (form, drawer, dialog …). Click a screen to open it in the product.`),
        ]),
        h('div', { class: 'ls-body' }, [
          h('div', { class: 'ls-bar' }, [
            list.length > 20 ? h('input', { placeholder: 'Filter screens…', value: q.value, onInput: (e) => { q.value = e.target.value; shown.value = STEP }, style: 'width:220px' }) : null,
            h('span', null, ['Product: ', h('code', null, base)]),
            editing.value
              ? [
                  h('input', { value: draft.value, placeholder: `Product address (e.g. ${DEFAULT})`, onInput: (e) => (draft.value = e.target.value), style: 'width:240px' }),
                  h('button', { type: 'button', onClick: () => { setProductBase(draft.value); editing.value = false } }, 'Save'),
                  h('button', { type: 'button', onClick: () => (editing.value = false) }, 'Cancel'),
                ]
              : h('button', { type: 'button', onClick: () => { draft.value = base; editing.value = true } }, 'Change'),
          ]),
          ...[...groups].map(([mod, items]) =>
            h('div', { class: 'ls-group' }, [
              h('div', { class: 'ls-group-head' }, MODULE_LABEL(mod)),
              ...items.map((x) =>
                h('div', { class: 'ls-row' }, [
                  h('div', null, x.r.needsRecord && x.r.open ? [x.r.title] : link(x.r.path, x.r.title)),
                  h('div', { class: 'ls-path' }, x.r.needsRecord
                    ? [x.r.path, h('div', null, x.r.open ? ['Open a record first: ', link(x.r.open, x.r.open)] : 'Open a record first')]
                    : x.r.path),
                  h('div', { class: 'ls-where' }, x.depth === 0
                    ? h('span', { class: 'ls-pill ls-pill--direct' }, 'On the page')
                    : ['Inside ', h('b', null, `<${x.in}>`)]),
                ])
              ),
            ])
          ),
          filtered.value.length > shown.value
            ? h('button', { type: 'button', class: 'ls-more', style: 'margin-top:10px', onClick: () => (shown.value += 200) }, `Show more (${filtered.value.length - shown.value} left)`)
            : null,
        ]),
      ])
    }
  },
})
