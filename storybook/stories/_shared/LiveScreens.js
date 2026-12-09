/**
 * "Where it is used in the product": every live product screen that shows a
 * component, from stories/_shared/screens.json (npm run screens). Each screen
 * opens the running product in a new tab (base address: product-url.js).
 *
 *   h(LiveScreens, { name: 'MButton' })
 */
import { h, defineComponent, ref, computed, resolveComponent, onErrorCaptured } from 'vue'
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
.ls-row { display: flex; flex-direction: column; gap: 8px; padding: 10px 0 12px; border-top: 1px solid var(--border-color); font-size: 12px; }
.ls-screen { display: flex; gap: 10px; align-items: baseline; flex-wrap: wrap; }
.ls-screen .ls-name { font-size: 13px; font-weight: 500; }
.ls-card { display: flex; flex-direction: column; gap: 8px; padding: 14px 0 16px; border-top: 1px solid var(--border-color); font-size: 12px; }
.ls-on { font-size: 12px; color: var(--neutral-regular); line-height: 1.7; }
.ls-on b { color: var(--page-text-color); font-weight: 600; }
.ls-on a { color: var(--page-link-color); text-decoration: none; }
.ls-on a:hover { text-decoration: underline; }
.ls-sep { color: var(--neutral-regular); padding: 0 2px; }
.ls-link-btn { border: 0; background: none; padding: 0; color: var(--page-link-color); font-size: 12px; cursor: pointer; }
.ls-when { font-size: 12px; color: var(--page-text-color); line-height: 1.5; }
.ls-when b { font-weight: 600; }
.ls-when code { font-family: ui-monospace, Consolas, monospace; font-size: 11px; color: var(--neutral-regular); overflow-wrap: anywhere; }
.ls-ph { font-style: italic; border-bottom: 1px dashed currentColor; opacity: .75; padding: 0 1px; }
.ls-row--head { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .04em; color: var(--neutral-regular); padding: 6px 0; border-top: 0; }
.ls-used { display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.ls-used-item { display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.ls-prev { display: block; width: 100%; max-width: 100%; overflow: hidden; cursor: pointer; border-radius: 6px; outline: 1px solid transparent; outline-offset: 3px; }
.ls-prev:hover { outline-color: var(--primary); }
.ls-prev--inline { display: flex; align-items: center; min-height: 32px; }
.ls-prev > * { max-width: 100%; }
.ls-tag { font-family: ui-monospace, Consolas, monospace; font-size: 11px; color: var(--neutral-regular); overflow-wrap: anywhere; line-height: 1.4; }
.ls-tag b { color: var(--page-text-color); font-weight: 600; }
.ls-uses { font-size: 11px; color: var(--neutral-regular); }
.ls-row > * { min-width: 0; }
.ls-row a { color: var(--page-link-color); text-decoration: none; overflow-wrap: anywhere; }
.ls-screen .ls-path { font-size: 11px; }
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

const SHOW_VARIANTS = 3
/** When it shows, in steps a tester can follow; from the v-if written around it in the product code. */
const WHEN = [
  [/bulkUpdateErrors|generalErrors/, 'Select items in the list → run a bulk action (update, delete …) → the server says some items failed. Not shown when everything succeeds.'],
  [/licen[cs]e|isTrial/i, 'Open the dashboard while the licence or trial is about to expire. Closing it hides it until the next visit.'],
  [/displaySecurityPopup|selfServiceSetting/, 'Open the dashboard while security questions are not set up for the user.'],
  [/tenantAnnouncements/, 'Open the dashboard while an announcement is published.'],
  [/changeScheduleDetected/, 'Save a change whose schedule overlaps another change.'],
  [/authError|registerError|linkError|changePasswordError|forgotPasswordError/, 'Submit the form with wrong data (wrong password, expired link …): the server returns an error.'],
  [/Success\b|changePasswordSuccess|forgotPasswordSuccess/, 'After a successful submit (note: some of these values are never filled in the code, so the banner never shows).'],
  [/failed|pollError|expired/i, 'When the background job fails or its status can no longer be read.'],
  [/[Ee]rror|[Ww]arning[Mm]essage|message/, 'When the server or a check returns a message for this form.'],
]
const whenText = (w) => (WHEN.find(([re]) => re.test(w)) || [null, 'When this condition in the code is true.'])[1]
/** Components drawn at the full width of the row, as on the screen (the rest keep their own width). */
const BLOCK = /Alert|Card|Collapse|Table|Grid|Form|Comment|Divider|Steps|Tabs|Upload|Editor|Input|Select|Picker/
/** How the component is written on that screen: [{ a: props, t: label, i: icon, n: uses in the product }]. */
const variantsFor = (name, idx) => (idx || []).map((i) => screens.variants?.[name]?.[i]).filter(Boolean)
const tagText = (name, v) => {
  const props = Object.entries(v.a).map(([k, x]) => (x === true ? k : x === '…' ? `:${k}="…"` : typeof x === 'string' ? `${k}="${x}"` : `:${k}="${x}"`))
  return `<${name}${props.length ? ' ' + props.join(' ') : ''}>`
}
/** Renders the real product component with the props written on that screen (bound values left out). */
const Preview = defineComponent({
  name: 'LsPreview',
  props: { comp: String, v: Object },
  setup(props) {
    const failed = ref(false)
    onErrorCaptured(() => { failed.value = true; return false })
    return () => {
      if (failed.value) return h('span', { class: 'ls-uses' }, 'No preview (needs data from the screen)')
      const C = resolveComponent(props.comp)
      if (typeof C === 'string') return h('span', { class: 'ls-uses' }, 'No preview')
      const p = Object.fromEntries(Object.entries(props.v.a).filter(([, x]) => x !== '…'))
      // Text written as a bound prop (:message="msg") comes from the screen: show it as a marked placeholder.
      const bound = ['message', 'title', 'description', 'text'].find((k) => props.v.a[k] === '…')
      const label = props.v.t && props.v.t !== '…' ? props.v.t : props.v.i ? null : bound ? null : 'Label'
      const kids = () => [
        // an icon inside richer content (a link's chevron) is part of that content, not the component's own icon
        props.v.i && (!props.v.x || /Button|Badge|Avatar|Tag/.test(props.comp)) ? h(resolveComponent('MIcon'), { name: props.v.i }) : null,
        props.v.x ? h('span', { innerHTML: props.v.x }) : label,
        !props.v.x && !label && bound ? h('i', { class: 'ls-ph', title: 'Filled in by the screen' }, bound) : null,
        !props.v.x && !label && !bound && BLOCK.test(props.comp) ? h('i', { class: 'ls-ph', title: 'Filled in by the screen' }, 'text from the screen') : null,
      ].filter(Boolean)
      return h(C, p, { default: kids })
    }
  },
})

const MODULE_LABEL = (m) => (m === 'app' ? 'App shell' : m === 'other' ? 'Other' : m.replace(/[-_]/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()))
const STEP = 12
const SCREENS_SHOWN = 6

/** Screens for one component: [{ r: route, in, depth }], nearest first. */
export const screensFor = (name) => (screens.components[name] || []).map(([ri, inName, depth, idx]) => ({ r: screens.routes[ri], in: inName, depth, idx }))
export const screenCount = (name) => (screens.components[name] || []).length

export const LiveScreens = defineComponent({
  name: 'LiveScreens',
  props: { name: { type: String, required: true } },
  setup(props) {
    ensureStyle()
    const q = ref('')
    const shown = ref(STEP)
    const expanded = ref({})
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
      const base = productBase.value
      const link = (path, label) => h('a', { href: productUrl(path), target: '_blank', rel: 'noopener' }, label)
      const open = (path) => window.open(productUrl(path), '_blank', 'noopener')
      const target = (r) => (r.needsRecord ? r.open : r.path)

      // One card per distinct way it is used (same props and text; layout classes ignored), with every screen
      // that shows it, instead of one row per screen repeating the same component.
      const byLook = new Map()
      let noMarkup = 0
      for (const x of filtered.value) {
        const vs = (x.idx || []).map((i) => [i, screens.variants?.[props.name]?.[i]]).filter(([, v]) => v)
        if (!vs.length) { noMarkup++; continue }
        for (const [i, v] of vs) {
          const { class: _c, style: _s, ...look } = v.a
          const key = JSON.stringify([look, v.t || ''])
          if (!byLook.has(key)) byLook.set(key, { members: new Map(), screens: new Map() })
          const g = byLook.get(key)
          g.members.set(i, v)
          if (!g.screens.has(x.r.path)) g.screens.set(x.r.path, x.r)
        }
      }
      const cards = [...byLook.values()].map((g) => {
        const ms = [...g.members.values()]
        const rep = ms.reduce((a, b) => (b.n > a.n ? b : a))
        return { rep, ways: ms.length, uses: ms.reduce((t, m) => t + m.n, 0), screens: [...g.screens.values()] }
      }).sort((a, b) => b.screens.length - a.screens.length || b.uses - a.uses)
      const visible = cards.slice(0, shown.value)

      const card = (c, k) => {
        const first = c.screens.find((r) => target(r))
        const open_ = expanded.value[k]
        const list_ = open_ ? c.screens : c.screens.slice(0, SCREENS_SHOWN)
        return h('div', { class: 'ls-card' }, [
          h('div', { class: ['ls-prev', BLOCK.test(props.name) ? '' : 'ls-prev--inline'], title: first ? `Open ${first.title} in the product` : undefined, onClick: first ? () => open(target(first)) : undefined }, [h(Preview, { comp: props.name, v: c.rep })]),
          h('div', { class: 'ls-when' }, c.rep.w
            ? [h('b', null, 'Shows when: '), whenText(c.rep.w), ' ', h('code', null, `v-if="${c.rep.w}"`)]
            : [h('b', null, 'Shows: '), 'always, when the screen opens.']),
          h('div', { class: 'ls-tag' }, [
            h('b', null, tagText(props.name, c.rep)),
            h('span', { class: 'ls-uses' }, `  · ${c.uses} use${c.uses === 1 ? '' : 's'} in the code${c.ways > 1 ? ` · written ${c.ways} slightly different ways (layout classes only)` : ''}`),
          ]),
          h('div', { class: 'ls-on' }, [
            h('b', null, `On ${c.screens.length} screen${c.screens.length === 1 ? '' : 's'}: `),
            ...list_.flatMap((r, i) => [i ? h('span', { class: 'ls-sep' }, ' · ') : null, target(r) ? link(target(r), r.title) : h('span', null, r.title)]),
            c.screens.length > SCREENS_SHOWN
              ? h('button', { type: 'button', class: 'ls-link-btn', onClick: () => (expanded.value = { ...expanded.value, [k]: !open_ }) }, open_ ? '  · show less' : `  · + ${c.screens.length - SCREENS_SHOWN} more`)
              : null,
          ]),
        ])
      }

      return h('details', { class: 'ls', open: true }, [
        h('summary', null, [
          h('span', { class: 'ls-title' }, `Where it is used in the product: ${cards.length} distinct way${cards.length === 1 ? '' : 's'}, on ${list.length} screen${list.length === 1 ? '' : 's'}`),
          h('span', { class: 'ls-meta' }, 'Each card is one way the component is written, shown once with its real text, when it appears and the screens that show it. Click the preview or a screen to open it in the product. Underlined italic words are filled in by the screen.'),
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
          ...visible.map((c, i) => card(c, i)),
          cards.length > shown.value
            ? h('button', { type: 'button', class: 'ls-more', style: 'margin-top:10px', onClick: () => (shown.value += 20) }, `Show more (${cards.length - shown.value} left)`)
            : null,
          noMarkup ? h('div', { class: 'ls-uses', style: 'margin-top:10px' }, `${noMarkup} more screen${noMarkup === 1 ? '' : 's'} show it through a shared component whose markup is built in code, so there is nothing fixed to preview.`) : null,
        ]),
      ])
    }
  },
})
