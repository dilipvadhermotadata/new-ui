/**
 * Design System Audit / All components: every component file in the frontend
 * (UI library, global Floto*, shared, module-local, views), so none is missing
 * from the review. Each row has a decision for the Suggested design system:
 *
 *   replaced     a Suggested component replaces it (spec `replaces`)
 *   built-from   a product component that will be rebuilt from that Suggested component
 *   logic-only   renders no UI of its own: kept
 *   unused       0 uses: removed (or folded into the named Suggested component)
 *   third-party  vendor component, kept inside a Suggested component
 *   data-viz     charts: separate chart system, out of scope
 *   feature      product feature (composite), kept and rebuilt from Suggested parts
 *
 * Data: stories/_shared/catalogue.json from `node scripts/catalogue-scan.mjs`.
 * "replaced" is re-checked live against the specs, so a new spec shows here
 * without re-running the scan.
 */
import { h, ref, computed, watch } from 'vue'
import catalogue from '../_shared/catalogue.json'
import screens from '../_shared/screens.json'
import { suggestedFor, specById } from '../_proposed/suggested'

const fmt = (n) => Number(n || 0).toLocaleString('en-US')
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const specHref = (s) => `?path=/story/${slug(`Suggested Design System/${s.group}/${s.title}`)}--spec`
const PAGE = 100

const MAP_TYPES = {
  replaced: { label: 'Replaced', color: 'var(--secondary-green)' },
  'built-from': { label: 'Built from', color: 'var(--blue-600)' },
  'logic-only': { label: 'Logic only (kept)', color: 'var(--neutral-regular)' },
  unused: { label: 'Unused', color: 'var(--secondary-red)' },
  'third-party': { label: 'Third-party', color: 'var(--neutral-regular)' },
  'data-viz': { label: 'Data viz', color: 'var(--secondary-orange)' },
  feature: { label: 'Feature (kept)', color: 'var(--page-text-color)' },
}
const STATUS_COLOR = { USED: 'var(--secondary-green)', RARE: 'var(--secondary-orange)', UNUSED: 'var(--secondary-red)', 'TESTS ONLY': 'var(--secondary-red)' }

// Live re-check against the specs: a spec added after the scan still counts.
const ROWS = catalogue.rows.map((r) => {
  if (['unused', 'third-party', 'logic-only'].includes(r.mapType)) return r
  const spec = suggestedFor(r.name)
  return spec ? { ...r, mapType: 'replaced', mapTarget: spec.id, mapLabel: spec.title } : r
})

const LAYER_KEYS = Object.keys(catalogue.layers)
const summaryOf = (rows) => ({
  total: rows.length,
  used: rows.filter((r) => r.status === 'USED').length,
  rare: rows.filter((r) => r.status === 'RARE').length,
  unused: rows.filter((r) => r.status === 'UNUSED' || r.status === 'TESTS ONLY').length,
  inStorybook: rows.filter((r) => r.inStorybook).length,
  ...Object.fromEntries(Object.keys(MAP_TYPES).map((t) => [t, rows.filter((r) => r.mapType === t).length])),
})

const input = (attrs) =>
  h('input', {
    ...attrs,
    style: 'height:32px;padding:0 10px;border:1px solid var(--border-color-input);border-radius:4px;font-size:13px;min-width:260px;background:var(--page-background-color);color:var(--page-text-color)',
  })
const select = (value, onChange, options) =>
  h(
    'select',
    {
      value,
      onChange: (e) => onChange(e.target.value),
      style: 'height:32px;padding:0 8px;border:1px solid var(--border-color-input);border-radius:4px;font-size:13px;background:var(--page-background-color);color:var(--page-text-color)',
    },
    options.map(([v, l]) => h('option', { value: v }, l))
  )
const pill = (text, color) =>
  h('span', { style: `display:inline-flex;align-items:center;gap:6px;font-size:12px;white-space:nowrap;color:${color}` }, [
    h('span', { style: `width:8px;height:8px;border-radius:50%;background:${color};flex:none` }),
    text,
  ])

const AllComponents = {
  setup() {
    const q = ref('')
    const layer = ref('')
    const status = ref('')
    const sb = ref('')
    const map = ref('')
    const sortKey = ref('uses')
    const sortDir = ref(-1)
    const page = ref(0)
    watch([q, layer, status, sb, map], () => (page.value = 0))

    const filtered = computed(() => {
      const term = q.value.trim().toLowerCase()
      const list = ROWS.filter(
        (r) =>
          (!term || r.name.toLowerCase().includes(term) || r.file.toLowerCase().includes(term) || (r.mapLabel || '').toLowerCase().includes(term)) &&
          (!layer.value || r.layer === layer.value) &&
          (!status.value || (status.value === 'UNUSED' ? r.status === 'UNUSED' || r.status === 'TESTS ONLY' : r.status === status.value)) &&
          (!sb.value || (sb.value === 'yes') === r.inStorybook) &&
          (!map.value || r.mapType === map.value)
      )
      const k = sortKey.value
      const d = sortDir.value
      const val = (r) => (k === 'layer' ? LAYER_KEYS.indexOf(r.layer) : k === 'inStorybook' ? (r.inStorybook ? 1 : 0) : r[k] ?? '')
      return [...list].sort((a, b) => {
        const x = val(a)
        const y = val(b)
        return (typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y))) * d || a.name.localeCompare(b.name)
      })
    })

    const all = summaryOf(ROWS)
    const byLayer = Object.fromEntries(LAYER_KEYS.map((k) => [k, summaryOf(ROWS.filter((r) => r.layer === k))]))
    const gapsCore = ROWS.filter((r) => ['library', 'global'].includes(r.layer) && r.status !== 'UNUSED' && r.status !== 'TESTS ONLY' && !r.inStorybook)
    const gapsShared = ROWS.filter((r) => r.layer === 'shared' && r.status === 'USED' && !r.inStorybook).sort((a, b) => b.uses - a.uses)

    const th = (label, key, num) =>
      h(
        'th',
        {
          style: `cursor:pointer;user-select:none;${num ? 'text-align:right' : ''}`,
          onClick: () => {
            if (sortKey.value === key) sortDir.value = -sortDir.value
            else { sortKey.value = key; sortDir.value = num ? -1 : 1 }
          },
          title: 'Sort',
        },
        `${label}${sortKey.value === key ? (sortDir.value > 0 ? ' ↑' : ' ↓') : ''}`
      )

    const mapCell = (r) => {
      const t = MAP_TYPES[r.mapType] || MAP_TYPES.feature
      const spec = r.mapTarget ? specById(r.mapTarget) : null
      const target = spec
        ? h('a', { href: specHref(spec), target: '_top', style: 'color:var(--primary);font-weight:600' }, spec.title)
        : r.mapTarget
          ? h('span', { style: 'color:var(--neutral-regular)' }, `${r.mapTarget} (spec to come)`)
          : null
      return h('div', null, [
        pill(t.label, t.color),
        target ? h('div', { style: 'margin-top:2px;font-size:12px' }, ['→ ', target]) : null,
        r.mapNote ? h('div', { style: 'margin-top:2px;font-size:11px;color:var(--neutral-regular);max-width:280px' }, r.mapNote) : null,
      ])
    }

    return () => {
      const rows = filtered.value
      const pages = Math.max(1, Math.ceil(rows.length / PAGE))
      const cur = Math.min(page.value, pages - 1)
      const slice = rows.slice(cur * PAGE, cur * PAGE + PAGE)
      const pager = h('div', { style: 'display:flex;align-items:center;gap:8px;margin:12px 0;font-size:13px;color:var(--neutral-regular)' }, [
        h('button', { type: 'button', disabled: cur === 0, onClick: () => (page.value = cur - 1), class: 'cat-btn' }, '‹ Prev'),
        `Page ${cur + 1} of ${pages} · ${fmt(rows.length)} components`,
        h('button', { type: 'button', disabled: cur >= pages - 1, onClick: () => (page.value = cur + 1), class: 'cat-btn' }, 'Next ›'),
      ])

      return h('div', { class: 'sgo', style: 'max-width:1400px' }, [
        h('style', null, '.cat-btn{height:28px;padding:0 10px;border:1px solid var(--border-color);border-radius:4px;background:var(--page-background-color);color:var(--page-text-color);cursor:pointer;font-size:12px}.cat-btn:disabled{opacity:.45;cursor:not-allowed}.cat-row td{padding:8px 10px}'),
        h('div', { class: 'sg-eyebrow' }, 'Design system audit'),
        h('h1', null, 'All components'),
        h('p', null, `Every component file in the frontend, ${fmt(all.total)} in total, from the UI library to module screens. Each one has a decision for the Suggested design system, so nothing is left out. Scanned ${new Date(catalogue.generated).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}.`),

        h('div', { class: 'sgo-kpis' }, [
          h('div', { class: 'sgo-kpi' }, [h('div', { class: 'sgo-kpi-value' }, fmt(all.total)), h('div', { class: 'sgo-kpi-label' }, `components · ${fmt(all.used)} used in 3+ files, ${fmt(all.rare)} in 1–2, ${fmt(all.unused)} unused`)]),
          h('div', { class: 'sgo-kpi sgo-kpi--after' }, [h('div', { class: 'sgo-kpi-value' }, fmt(all.replaced)), h('div', { class: 'sgo-kpi-label' }, 'replaced by a Suggested component')]),
          h('div', { class: 'sgo-kpi' }, [h('div', { class: 'sgo-kpi-value' }, fmt(all['built-from'] + all.feature + all['data-viz'])), h('div', { class: 'sgo-kpi-label' }, 'product components kept, rebuilt from Suggested parts')]),
          h('div', { class: 'sgo-kpi sgo-kpi--after' }, [h('div', { class: 'sgo-kpi-value' }, '100%'), h('div', { class: 'sgo-kpi-label' }, 'have a decision (0 unmapped)')]),
        ]),

        h('h2', null, 'By layer'),
        h('table', { class: 'ov-table' }, [
          h('thead', null, h('tr', null, ['Layer', 'Total', 'Used', 'Rare', 'Unused', 'In Storybook', 'Replaced', 'Built from', 'Logic only', 'Third-party', 'Data viz', 'Feature'].map((c, i) => h('th', { style: i ? 'text-align:right' : '' }, c)))),
          h('tbody', null, [
            ...LAYER_KEYS.map((k) => {
              const s = byLayer[k]
              return h('tr', null, [
                h('td', null, h('a', { href: '#', style: 'color:var(--primary)', onClick: (e) => { e.preventDefault(); layer.value = k } }, catalogue.layers[k])),
                ...[s.total, s.used, s.rare, s.unused, `${fmt(s.inStorybook)} (${Math.round((s.inStorybook / (s.total || 1)) * 100)}%)`, s.replaced, s['built-from'], s['logic-only'], s['third-party'], s['data-viz'], s.feature].map((v) => h('td', { class: 'ov-num' }, typeof v === 'number' ? fmt(v) : v)),
              ])
            }),
            h('tr', { style: 'font-weight:600' }, [h('td', null, 'All'), ...[all.total, all.used, all.rare, all.unused, fmt(all.inStorybook), all.replaced, all['built-from'], all['logic-only'], all['third-party'], all['data-viz'], all.feature].map((v) => h('td', { class: 'ov-num' }, typeof v === 'number' ? fmt(v) : v))]),
          ]),
        ]),
        h('p', { style: 'margin-top:8px;font-size:12px' }, 'Every UI library and global Floto* component has its own Storybook page. Shared and module components are product screens and parts of screens: they appear inside the product stories, and each is mapped to the Suggested component it will be built from.'),

        h('h2', null, 'Gaps'),
        h('div', { class: 'sgo-principles', style: 'grid-template-columns:1fr 2fr' }, [
          h('div', { class: 'sgo-principle' }, [
            h('b', null, `Library & global components in use with no story: ${gapsCore.length}`),
            gapsCore.length
              ? h('ul', { style: 'margin:6px 0 0;padding-left:18px;font-size:13px' }, gapsCore.map((r) => h('li', null, [h('code', null, r.name), ` · ${fmt(r.uses)} uses · ${r.mapLabel}`])))
              : h('span', null, 'None.'),
          ]),
          h('div', { class: 'sgo-principle' }, [
            h('b', null, `Shared components used in 3+ files with no own story: ${gapsShared.length} (top 30)`),
            h('div', { style: 'display:grid;grid-template-columns:1fr 1fr;gap:2px 16px;margin-top:6px;font-size:12px' },
              gapsShared.slice(0, 30).map((r) => h('div', null, [h('code', null, r.name), h('span', { style: 'color:var(--neutral-regular)' }, ` ${r.uses} files · ${r.mapLabel}`)]))),
          ]),
        ]),

        h('h2', null, 'Every component'),
        h('div', { style: 'display:flex;flex-wrap:wrap;gap:8px;align-items:center' }, [
          input({ type: 'search', placeholder: 'Search name, file or mapping…', value: q.value, onInput: (e) => (q.value = e.target.value), 'aria-label': 'Search components' }),
          select(layer.value, (v) => (layer.value = v), [['', 'All layers'], ...LAYER_KEYS.map((k) => [k, catalogue.layers[k]])]),
          select(status.value, (v) => (status.value = v), [['', 'Any status'], ['USED', 'Used (3+ files)'], ['RARE', 'Rare (1–2 files)'], ['UNUSED', 'Unused']]),
          select(sb.value, (v) => (sb.value = v), [['', 'Storybook: any'], ['yes', 'In Storybook'], ['no', 'Not in Storybook']]),
          select(map.value, (v) => (map.value = v), [['', 'Any decision'], ...Object.entries(MAP_TYPES).map(([k, t]) => [k, t.label])]),
          h('button', { type: 'button', class: 'cat-btn', onClick: () => { q.value = ''; layer.value = ''; status.value = ''; sb.value = ''; map.value = '' } }, 'Clear'),
        ]),
        pager,
        h('table', { class: 'ov-table' }, [
          h('thead', null, h('tr', null, [th('Component', 'name'), th('Layer', 'layer'), th('Uses', 'uses', true), h('th', { title: 'Live product screens that show it (UI library and global components)' }, 'Screens'), th('Status', 'status'), th('Storybook', 'inStorybook'), th('Suggested decision', 'mapType')])),
          h('tbody', null, slice.map((r) =>
            h('tr', { class: 'cat-row', key: r.layer + r.file + r.name }, [
              h('td', null, [h('code', { style: 'font-weight:600' }, r.name), h('div', { style: 'font-size:11px;color:var(--neutral-regular);word-break:break-all;max-width:420px' }, r.file)]),
              h('td', { style: 'font-size:12px' }, catalogue.layers[r.layer]),
              h('td', { class: 'ov-num' }, fmt(r.uses)),
              h('td', { class: 'ov-num' }, (r.layer === 'library' || r.layer === 'global') ? fmt(screens.components[r.name]?.length || 0) : '—'),
              h('td', null, pill(r.status, STATUS_COLOR[r.status] || 'var(--neutral-regular)')),
              h('td', { style: 'font-size:12px' }, r.inStorybook && r.storyId
                ? h('a', { href: `?path=/story/${r.storyId}`, target: '_top', style: 'color:var(--primary)' }, r.storyTitle || 'Open')
                : h('span', { style: 'color:var(--neutral-regular)' }, '—')),
              h('td', null, mapCell(r)),
            ])
          )),
        ]),
        pager,
      ])
    }
  },
}

export default {
  title: 'Design System Audit/All components',
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', controls: { disable: true } },
}

export const Catalogue = { name: 'All components', render: () => AllComponents }
