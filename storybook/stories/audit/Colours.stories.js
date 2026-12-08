/**
 * Design System Audit / Colours: every colour in the frontend.
 * Data: stories/_shared/colours.json (node scripts/colour-scan.mjs) and the
 * product usage scan (usage.json). "Colour by component" measures the real
 * rendered components in the browser, so it shows what users see today.
 */
import { h, ref, computed, onMounted, nextTick, resolveComponent, defineComponent } from 'vue'
import data from '../_shared/colours.json'
import usage from '../_shared/usage.json'
import DsButton from '../_proposed/DsButton.vue'
import DsBadge from '../_proposed/DsBadge.vue'
import DsAlert from '../_proposed/DsAlert.vue'

const fmt = (n) => Number(n || 0).toLocaleString('en-US')
const T = data.totals
const PAGE = 200
const HUES = ['Neutral', 'Red', 'Orange', 'Yellow', 'Green', 'Teal', 'Blue', 'Indigo / purple', 'Pink']
const STATUS_STYLE = {
  exact: 'background:var(--secondary-green-lighter, #e7f7ee);color:var(--secondary-green)',
  near: 'background:var(--blue-50);color:var(--blue-600)',
  shadow: 'background:var(--neutral-lightest);color:var(--neutral-regular)',
  'off-palette': 'background:var(--red-50, #fef2f2);color:var(--secondary-red)',
}
const CHECKER = 'background-image:linear-gradient(45deg,#ddd 25%,transparent 25%),linear-gradient(-45deg,#ddd 25%,transparent 25%),linear-gradient(45deg,transparent 75%,#ddd 75%),linear-gradient(-45deg,transparent 75%,#ddd 75%);background-size:8px 8px;background-position:0 0,0 4px,4px -4px,-4px 0'

// ---------------------------------------------------------------- small pieces
const swatch = (hex, size = 18, title) =>
  h('span', { title: title || hex || 'none', style: `display:inline-block;flex:none;width:${size}px;height:${size}px;border-radius:4px;border:1px solid var(--border-color);vertical-align:middle;${CHECKER}` }, [
    hex ? h('span', { style: `display:block;width:100%;height:100%;border-radius:3px;background:${hex}` }) : h('span', { style: 'display:block;font-size:10px;line-height:16px;text-align:center;color:var(--neutral-regular)' }, '–'),
  ])
const badge = (status, text) => h('span', { style: `display:inline-block;padding:1px 6px;border-radius:4px;font-size:11px;font-weight:600;white-space:nowrap;${STATUS_STYLE[status] || ''}` }, text)
const nearestBadge = (n) => (!n ? null : n.status === 'shadow' ? badge('shadow', 'shadow → elevation') : badge(n.status, `${n.status === 'off-palette' ? 'off · ' : ''}${n.role} · ΔE ${n.dE}`))
const kpi = (value, label, kind) => h('div', { class: ['sgo-kpi', kind && `sgo-kpi--${kind}`] }, [h('div', { class: 'sgo-kpi-value' }, value), h('div', { class: 'sgo-kpi-label' }, label)])
const table = (head, rows, opts = {}) =>
  h('table', { class: 'ov-table', style: opts.style }, [
    h('thead', null, h('tr', null, head.map((c, i) => h('th', { class: opts.num?.includes(i) ? 'ov-num' : null }, c)))),
    h('tbody', null, rows.map((r) => h('tr', null, r.map((c, i) => h('td', { class: opts.num?.includes(i) ? 'ov-num' : null }, c))))),
  ])
const short = (f) => f.replace('motadata-itsm-frontend-vue3/src/', 'product/').replace('motadata-ui-vue3/src/', 'ui/')
const control = 'height:28px;padding:0 8px;border:1px solid var(--border-color-input);border-radius:4px;font:inherit;font-size:13px;background:var(--page-background-color);color:var(--page-text-color)'
const btn = (label, onClick) => h('button', { type: 'button', onClick, style: `${control};cursor:pointer` }, label)

// ---------------------------------------------------------------- consolidation
function consolidationRows() {
  const core = data.consolidation.filter((c) => c.family === 'core')
  const fam = {}
  for (const c of data.consolidation.filter((c) => c.family !== 'core')) {
    const f = (fam[c.family] ||= { role: c.family, literals: 0, literalUses: 0, tokens: 0, exact: 0, near: 0, off: 0, members: 0 })
    for (const k of ['literals', 'literalUses', 'tokens', 'exact', 'near', 'off']) f[k] += c[k]
    f.members++
  }
  const roleHex = Object.fromEntries(data.roles.map((r) => [r.id, r.light]))
  return [
    ...core.map((c) => [h('span', { style: 'display:flex;gap:8px;align-items:center' }, [swatch(roleHex[c.role]), h('b', null, c.role)]), h('code', null, c.token), fmt(c.literals), fmt(c.literalUses), fmt(c.tokens), fmt(c.exact), fmt(c.near), fmt(c.off)]),
    ...Object.values(fam).map((f) => [
      h('span', { style: 'display:flex;gap:8px;align-items:center' }, [swatch(null), h('b', null, f.role === 'elevation' ? 'elevation (shadows)' : `${f.role} palette`)]),
      f.role === 'elevation' ? h('code', null, '--shadow-card') : `${f.members} colours, kept as a separate palette`,
      fmt(f.literals), fmt(f.literalUses), fmt(f.tokens), fmt(f.exact), fmt(f.near), fmt(f.off),
    ]),
  ]
}

// ---------------------------------------------------------------- literal grid
const LiteralGrid = defineComponent({
  setup() {
    const q = ref(''), status = ref('all'), hardOnly = ref(false), all = ref(false)
    const list = computed(() =>
      data.literals.filter((l) =>
        (status.value === 'all' || l.nearest?.status === status.value) &&
        (!hardOnly.value || l.hard > 0) &&
        (!q.value || l.hex.includes(q.value.toLowerCase().replace(/^#?/, '#')) || l.written.some((w) => w.includes(q.value.toLowerCase())))
      )
    )
    const grouped = computed(() => {
      const shown = all.value ? list.value : [...list.value].sort((a, b) => b.uses - a.uses).slice(0, PAGE)
      return HUES.map((hue) => [hue, shown.filter((l) => l.hue === hue).sort((a, b) => (hue === 'Neutral' ? b.l - a.l : a.h - b.h) || b.uses - a.uses)]).filter(([, ls]) => ls.length)
    })
    return () =>
      h('div', null, [
        h('div', { style: 'display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:12px' }, [
          h('input', { placeholder: 'Search #hex or rgb(…)', value: q.value, onInput: (e) => (q.value = e.target.value), style: `${control};width:220px` }),
          h('select', { value: status.value, onChange: (e) => (status.value = e.target.value), style: control }, ['all', 'exact', 'near', 'off-palette', 'shadow'].map((s) => h('option', { value: s }, s === 'all' ? 'All matches' : s))),
          h('label', { style: 'font-size:13px;display:flex;gap:6px;align-items:center' }, [h('input', { type: 'checkbox', checked: hardOnly.value, onChange: (e) => (hardOnly.value = e.target.checked) }), 'Hard-coded only']),
          h('span', { style: 'font-size:12px;color:var(--neutral-regular)' }, `${fmt(list.value.length)} colours${!all.value && list.value.length > PAGE ? ` · showing the ${PAGE} most used` : ''}`),
          !all.value && list.value.length > PAGE ? btn(`Show all ${fmt(list.value.length)}`, () => (all.value = true)) : null,
        ]),
        ...grouped.value.map(([hue, ls]) => [
          h('div', { class: 'sgo-group', style: 'margin:18px 0 8px' }, `${hue} · ${ls.length}`),
          h('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(178px,1fr));gap:8px' }, ls.map((l) =>
            h('div', { class: 'sgo-swatch', title: `Written as: ${l.written.join(', ')}\nTop files:\n${l.topFiles.map(([f, n]) => `${n}× ${short(f)}`).join('\n')}` }, [
              h('div', { style: `height:40px;${CHECKER}` }, h('div', { style: `height:100%;background:${l.hex}` })),
              h('div', { class: 'sgo-swatch-meta' }, [
                h('div', { style: 'display:flex;justify-content:space-between;gap:6px' }, [h('code', { style: 'color:var(--page-text-color)' }, l.hex), h('span', { style: 'color:var(--neutral-regular)' }, `${l.uses}× · ${l.files}f`)]),
                h('div', { style: 'font-size:11px;color:var(--neutral-regular);margin:2px 0 4px' }, l.hard ? `${l.hard} hard-coded` : 'tokens only'),
                nearestBadge(l.nearest),
              ]),
            ])
          )),
        ]).flat(),
      ])
  },
})

// ---------------------------------------------------------------- token table
const TokenTable = defineComponent({
  setup() {
    const q = ref(''), unusedOnly = ref(false), colourOnly = ref(true), all = ref(false)
    const list = computed(() =>
      data.tokens.filter((t) => (!colourOnly.value || t.light || t.dark) && (!unusedOnly.value || t.refs === 0) && (!q.value || t.name.includes(q.value)))
    )
    return () => {
      const shown = all.value ? list.value : list.value.slice(0, PAGE)
      return h('div', null, [
        h('div', { style: 'display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin-bottom:12px' }, [
          h('input', { placeholder: 'Filter tokens, e.g. --primary', value: q.value, onInput: (e) => (q.value = e.target.value), style: `${control};width:240px` }),
          h('label', { style: 'font-size:13px;display:flex;gap:6px;align-items:center' }, [h('input', { type: 'checkbox', checked: colourOnly.value, onChange: (e) => (colourOnly.value = e.target.checked) }), 'Colour tokens only']),
          h('label', { style: 'font-size:13px;display:flex;gap:6px;align-items:center' }, [h('input', { type: 'checkbox', checked: unusedOnly.value, onChange: (e) => (unusedOnly.value = e.target.checked) }), 'Unused only (0 references)']),
          h('span', { style: 'font-size:12px;color:var(--neutral-regular)' }, `${fmt(list.value.length)} tokens${!all.value && list.value.length > PAGE ? ` · showing ${PAGE}` : ''}`),
          !all.value && list.value.length > PAGE ? btn(`Show all ${fmt(list.value.length)}`, () => (all.value = true)) : null,
        ]),
        table(['Token', 'Light', 'Dark', 'Defined as', 'References', 'Files', 'Nearest role', 'Source'], shown.map((t) => [
          h('code', null, t.name),
          h('span', { style: 'display:flex;gap:6px;align-items:center' }, [swatch(t.light), h('code', { style: 'font-size:11px' }, t.light || '')]),
          h('span', { style: 'display:flex;gap:6px;align-items:center' }, [swatch(t.dark), h('code', { style: 'font-size:11px' }, t.dark || '')]),
          h('span', { style: 'font-size:11px;color:var(--neutral-regular)' }, t.raw),
          t.refs ? fmt(t.refs) : badge('off-palette', 'unused'),
          fmt(t.refFiles),
          nearestBadge(t.nearest),
          h('span', { style: 'font-size:11px;color:var(--neutral-regular)' }, t.runtime ? 'set from JS' : short(t.source)),
        ]), { num: [4, 5] }),
      ])
    }
  },
})

// ---------------------------------------------------------------- colour by component (measured)
const BUTTON_MAP = {
  primary: 'primary', '(none)': 'primary', 'primary-alt': 'primary', success: 'primary',
  default: 'secondary', outline: 'secondary', dashed: 'secondary', warning: 'secondary', info: 'secondary', secondary: 'secondary',
  transparent: 'tertiary', text: 'tertiary', ghost: 'tertiary', neutral: 'tertiary', 'neutral-light': 'tertiary', 'neutral-lighter': 'tertiary', 'neutral-lightest': 'tertiary', icon: 'tertiary', 'card-action': 'tertiary',
  error: 'primary · danger', link: 'link',
}
const TAG_MAP = { '(none)': 'neutral', default: 'neutral', 'neutral-lighter': 'neutral', primary: 'brand', success: 'success', warning: 'warning', orange: 'warning', error: 'danger', red: 'danger', info: 'info' }
const ALERT_MAP = { error: 'danger', warning: 'warning', info: 'info', success: 'success' }
const valuesOf = (comp, prop, extra = []) => {
  const v = Object.keys(usage.components[comp]?.props?.[prop] || {}).filter((x) => !['(dynamic)', ''].includes(x)).map((x) => (x === '(not set)' ? '(none)' : x))
  return [...new Set([...v, ...extra])]
}
const usesOfValue = (comp, prop, v) => usage.components[comp]?.props?.[prop]?.[v === '(none)' ? '(not set)' : v] || 0

const ByComponent = defineComponent({
  setup() {
    const root = ref(null)
    const measured = ref({})
    const MButton = resolveComponent('MButton'), MTag = resolveComponent('MTag'), MAlert = resolveComponent('MAlert')
    const groups = [
      {
        title: 'Button (MButton variant → suggested variant)',
        rows: valuesOf('MButton', 'variant', Object.keys(BUTTON_MAP).filter((k) => k !== '(none)')).map((v) => {
          const to = BUTTON_MAP[v] || 'secondary'
          return {
            key: `btn-${v}`, label: v, uses: usesOfValue('MButton', 'variant', v), to,
            today: () => h(MButton, v === '(none)' ? {} : { variant: v }, () => 'Button'),
            next: () => h(DsButton, { variant: to.split(' ')[0], tone: to.includes('danger') ? 'danger' : 'default' }, () => 'Button'),
          }
        }),
      },
      {
        title: 'Tag / Badge (MTag variant → Badge tone)',
        rows: valuesOf('MTag', 'variant', ['primary', 'success', 'warning', 'orange', 'error', 'neutral-lighter', 'default']).map((v) => ({
          key: `tag-${v}`, label: v, uses: usesOfValue('MTag', 'variant', v), to: TAG_MAP[v] || 'neutral',
          today: () => h(MTag, v === '(none)' ? {} : { variant: v }, () => 'Status'),
          next: () => h(DsBadge, { tone: TAG_MAP[v] || 'neutral', label: 'Status' }),
        })),
      },
      {
        title: 'Alert (MAlert type → Alert tone)',
        rows: ['error', 'warning', 'info', 'success'].map((v) => ({
          key: `alert-${v}`, label: v, uses: usesOfValue('MAlert', 'type', v), to: ALERT_MAP[v],
          today: () => h('div', { style: 'width:220px' }, h(MAlert, { type: v, message: 'Message', showIcon: true })),
          next: () => h('div', { style: 'width:220px' }, h(DsAlert, { tone: ALERT_MAP[v] }, () => 'Message')),
        })),
      },
    ]
    const SEVERITY = ['critical', 'major', 'warning', 'clear', 'down', 'up', 'unreachable', 'maintenance', 'suspended', 'stop', 'disable', 'none', 'unknown']
    const sevTone = { critical: 'danger', major: 'danger', down: 'danger', warning: 'warning', unreachable: 'warning', clear: 'success', up: 'success', maintenance: 'info', suspended: 'neutral', stop: 'neutral', disable: 'neutral', none: 'neutral', unknown: 'neutral' }
    const tokenHex = Object.fromEntries(data.tokens.map((t) => [t.name, t.light]))

    const read = (el) => {
      if (!el) return null
      const target = el.matches('.ant-alert, .ant-tag, .ant-btn, button, a, [class*="ds-"]') ? el : el.querySelector('.ant-alert, .ant-tag, .ant-btn, button, [class*="ds-"]') || el
      const cs = getComputedStyle(target)
      const norm = (c) => (!c || c === 'rgba(0, 0, 0, 0)' || c === 'transparent' ? null : c)
      return { bg: norm(cs.backgroundColor), fg: norm(cs.color), bd: cs.borderTopWidth !== '0px' && cs.borderTopStyle !== 'none' ? norm(cs.borderTopColor) : null }
    }
    onMounted(async () => {
      await nextTick()
      // Measure without the Suggested restyle (after.css) so "today" is the real product look.
      const html = document.documentElement
      const mode = html.getAttribute('data-design')
      if (mode && mode !== 'before') html.setAttribute('data-design', 'before')
      const out = {}
      root.value?.querySelectorAll('[data-measure]').forEach((el) => (out[el.dataset.measure] = read(el.firstElementChild)))
      if (mode && mode !== 'before') html.setAttribute('data-design', mode)
      measured.value = out
    })
    const chips = (m) =>
      m ? h('span', { style: 'display:flex;gap:4px;align-items:center;font-size:11px;color:var(--neutral-regular)' }, [swatch(m.bg, 16, `background ${m.bg || 'none'}`), swatch(m.fg, 16, `text ${m.fg}`), swatch(m.bd, 16, `border ${m.bd || 'none'}`)]) : null
    return () =>
      h('div', { ref: root }, [
        h('p', null, 'Each row renders the real component and reads its colours in the browser: background · text · border. Hover a swatch for the value.'),
        ...groups.map((g) => [
          h('div', { class: 'sgo-group', style: 'margin:18px 0 8px' }, g.title),
          table(['Today', 'Rendered', 'Colours (bg · text · border)', 'Uses', 'Suggested', 'Rendered', 'Colours'], g.rows.map((r) => [
            h('code', null, r.label),
            h('div', { 'data-measure': `${r.key}-today` }, [r.today()]),
            chips(measured.value[`${r.key}-today`]),
            fmt(r.uses),
            h('code', null, r.to),
            h('div', { 'data-measure': `${r.key}-next` }, [r.next()]),
            chips(measured.value[`${r.key}-next`]),
          ]), { num: [3] }),
        ]).flat(),
        h('div', { class: 'sgo-group', style: 'margin:18px 0 8px' }, 'Status / severity dots (--severity-* → Badge tone)'),
        table(['Severity', 'Dot', 'Lighter', 'Lightest', 'Suggested tone'], SEVERITY.map((s) => [
          h('code', null, s),
          h('span', { style: 'display:flex;gap:6px;align-items:center' }, [swatch(tokenHex[`--severity-${s}`]), h('code', { style: 'font-size:11px' }, tokenHex[`--severity-${s}`] || '—')]),
          swatch(tokenHex[`--severity-${s}-lighter`]),
          swatch(tokenHex[`--severity-${s}-lightest`]),
          h(DsBadge, { tone: sevTone[s], dot: true, label: s }),
        ])),
        h('p', { style: 'margin-top:8px' }, 'Severity colours stay as their own palette for monitoring data (charts, topology). In UI chrome a status is shown with a Badge tone, always with text.'),
      ])
  },
})

// ---------------------------------------------------------------- page
const Page = {
  setup: () => () =>
    h('div', { class: 'sgo', style: 'max-width:1320px' }, [
      h('div', { class: 'sg-eyebrow' }, 'Design system audit'),
      h('h1', null, 'Colours'),
      h('p', null, `Every colour written in the product and the UI library: ${fmt(data.scanned.files)} files (.less .css .vue .js .ts; tests and node_modules skipped). Each colour is matched to the nearest suggested colour role with CIEDE2000 on light-theme values (translucent colours are mixed onto white first): exact ΔE < 1, near ΔE < 5, off-palette above that.`),
      h('div', { class: 'sgo-kpis' }, [
        kpi(fmt(T.literals), `distinct colour values (${fmt(T.literalUses)} occurrences)`, 'before'),
        kpi(fmt(T.hardCodedUses), `hard-coded uses outside tokens, in ${fmt(T.filesWithHardCoded)} files`, 'before'),
        kpi(fmt(T.colourTokens), `colour tokens defined (${fmt(T.tokens)} CSS variables in all)`),
        kpi(fmt(T.unusedColourTokens), 'colour tokens never referenced', 'before'),
      ]),
      h('div', { class: 'sgo-kpis', style: 'margin-top:0' }, [
        kpi(fmt(T.undefinedRefs), 'variables referenced but never defined', 'before'),
        kpi(fmt(T.offPalette), `off-palette colours (ΔE ≥ 5 from every role); ${fmt(T.near)} near, ${fmt(T.exact)} exact`, 'before'),
        kpi(fmt(T.shadowLiterals), 'colours used only in shadows → 3 elevation levels'),
        kpi(`${fmt(T.literals)} → ${T.coreRoles}`, 'colour values → suggested core roles (+ severity and chart palettes)', 'after'),
      ]),
      h('p', null, [
        `Also: ${fmt(T.lessColourVars)} Less variables, ${fmt(T.runtimeTokens)} CSS variables set at runtime from JS (theme colours), and ${fmt(T.transparentLike.transparent)} uses of "transparent". `,
        data.scanned.skipped.length ? `Skipped as vendored/generated: ${data.scanned.skipped.map((s) => `${short(s.file)} (${s.kb} KB)`).join(', ')}.` : '',
      ]),
      h('p', null, `Themes: light = ${data.themes.light}. Dark = ${data.themes.dark}`),

      h('h2', null, 'Consolidation: where every colour goes'),
      h('p', null, 'Each colour value and colour token is assigned to its nearest suggested role. "Off" counts the ones that are not close to any role: those are the colours to remove or replace by hand.'),
      table(['Suggested role', 'Token', 'Colour values', 'Uses', 'Tokens', 'Exact', 'Near', 'Off'], consolidationRows(), { num: [2, 3, 4, 5, 6, 7] }),

      h('h2', null, 'Colour by component'),
      h(ByComponent),

      h('h2', null, `All colour values (${fmt(T.literals)}), grouped by hue`),
      h('p', null, 'Hover a swatch for how it is written and the files that use it most. Badge = nearest suggested role and its distance.'),
      h(LiteralGrid),

      h('h2', null, 'Hard-coded colours by file (top 40)'),
      h('p', null, 'Colours written directly in rules, templates or scripts instead of a token.'),
      table(['File', 'Hard-coded uses', 'Distinct colours'], data.files.slice(0, 40).map((f) => [h('code', { style: 'font-size:11px' }, short(f.file)), fmt(f.hard), fmt(f.distinct)]), { num: [1, 2] }),

      h('h2', null, 'Tokens (CSS custom properties)'),
      h(TokenTable),

      h('h2', null, `Referenced but never defined (${fmt(T.undefinedRefs)})`),
      h('p', null, 'var(--x) with no definition anywhere: these fall back to the browser default (or to the inline fallback, if one is given).'),
      table(['Variable', 'References', 'Files'], data.undefinedRefs.map((u) => [h('code', null, u.name), fmt(u.refs), h('span', { style: 'font-size:11px;color:var(--neutral-regular)' }, u.files.map(short).join(', '))]), { num: [1] }),

      h('h2', null, 'Colour props on components'),
      h('p', null, 'Colour and tone values written on component props in templates (usage scan).'),
      table(['Component', 'Prop', 'Value', 'Uses'], data.props.map((p) => [h('code', null, p.component), h('code', null, p.prop), h('span', { style: 'display:flex;gap:6px;align-items:center' }, [p.swatch ? swatch(p.swatch) : null, h('code', null, p.value)]), fmt(p.count)]), { num: [3] }),
    ]),
}

export default {
  title: 'Design System Audit/Colours',
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', controls: { disable: true } },
}

export const Colours = { name: 'Colours', render: () => Page }
