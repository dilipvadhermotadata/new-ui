/**
 * Management overview: for every component that has an "All variants" sheet,
 * how many options the design system offers and how many the product uses.
 * Numbers come live from each sheet (stories/_shared/VariantSheet.js), which
 * reads stories/_shared/usage.json (refresh: node scripts/usage-scan.mjs).
 */
import { h, defineComponent, ref, onMounted } from 'vue'
import usage from '../_shared/usage.json'

// Lazy: some product story modules touch stores, so load them after the app (Pinia) is set up.
const loaders = import.meta.glob(['../components/**/*.stories.js', '../product/**/*.stories.js'])

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const toRows = (modules) => modules
  .filter((m) => m.AllVariants?.parameters?.variantSummary && m.default?.title)
  .map((m) => ({
    ...m.AllVariants.parameters.variantSummary,
    title: m.default.title,
    group: m.default.title.startsWith('App Components') ? 'app' : 'library',
    href: `/?path=/story/${slug(m.default.title)}--all-variants`,
  }))
  .sort((a, b) => b.uses - a.uses)

const bySection = (obj) =>
  Object.entries(obj || {}).map(([sec, vals]) => h('div', null, [h('strong', null, sec + ': '), vals.join(', ')]))

const fmt = (n) => n.toLocaleString('en-US')
const sum = (list, k) => list.reduce((a, r) => a + (Array.isArray(r[k]) ? r[k].length : r[k]), 0)

function kpi(label, value, note, tone) {
  return h('div', { class: ['ov-kpi', tone && `ov-kpi--${tone}`] }, [
    h('div', { class: 'ov-kpi-value' }, value),
    h('div', { class: 'ov-kpi-label' }, label),
    note ? h('div', { class: 'ov-kpi-note' }, note) : null,
  ])
}

function table(list) {
  const head = ['Component', 'Uses in product', 'Files', 'Options offered', 'Used', 'Never used', 'Invalid values in code']
  return h('table', { class: 'ov-table' }, [
    h('thead', null, h('tr', null, head.map((c) => h('th', null, c)))),
    h(
      'tbody',
      null,
      list.map((r) => {
        const pct = r.offered ? Math.round((r.used / r.offered) * 100) : 0
        return h('tr', null, [
          h('td', null, [
            h('a', { href: r.href, target: '_top', class: 'ov-link' }, r.title.split('/').pop()),
            h('div', { class: 'ov-tag' }, `<${r.name}>`),
          ]),
          h('td', { class: 'ov-num' }, fmt(r.uses)),
          h('td', { class: 'ov-num' }, fmt(r.files)),
          h('td', { class: 'ov-num' }, r.offered),
          h('td', null, [
            h('div', { class: 'ov-bar' }, [h('span', { style: { width: pct + '%' } })]),
            h('div', { class: 'ov-small' }, `${r.used} of ${r.offered} (${pct}%)`),
          ]),
          h('td', { class: 'ov-list ov-list--zero' }, r.unused.length ? bySection(r.unusedBySection) : '—'),
          h('td', { class: 'ov-list ov-list--warn' }, r.invalid.length ? bySection(r.invalidBySection) : '—'),
        ])
      })
    ),
  ])
}

const Overview = defineComponent({
  setup() {
    const rows = ref(null)
    onMounted(async () => {
      const mods = await Promise.all(Object.values(loaders).map((load) => load().catch(() => null)))
      rows.value = toRows(mods.filter(Boolean))
    })
    return () => {
      if (!rows.value) return h('div', { class: 'vs-page' }, h('div', { class: 'vs-sheet' }, 'Reading every All variants sheet…'))
      const lib = rows.value.filter((r) => r.group === 'library')
      const app = rows.value.filter((r) => r.group === 'app')
      const btn = rows.value.find((r) => r.name === 'MButton')
      const all = [...lib, ...app]
      const unregistered = Object.keys(usage.components).filter((n) => /^M[A-Z]/.test(n) && !all.some((r) => r.name === n) && ['MLoader', 'MSpin'].includes(n))
      return h('div', { class: 'vs-page' }, [
        h('div', { class: 'vs-sheet' }, [
          h('div', { class: 'vs-header' }, [
            h('div', { class: 'vs-title' }, [h('code', null, 'Design system usage overview')]),
            h('div', { class: 'vs-total' }, `Scanned ${fmt(usage.files)} product .vue files on ${usage.generated}. Every number links to the component's "All variants" sheet.`),
          ]),
          h('div', { class: 'ov-kpis' }, [
            kpi('components with a variants sheet', String(all.length)),
            kpi('style options offered', fmt(sum(all, 'offered'))),
            kpi('options never used', fmt(sum(all, 'unused')), `${Math.round((sum(all, 'unused') / Math.max(1, sum(all, 'offered'))) * 100)}% of everything offered`, 'zero'),
            kpi('invalid values written in code', fmt(sum(all, 'invalid')), 'values the component does not support', 'warn'),
            btn ? kpi('buttons in the product', fmt(btn.uses), `${btn.offered} options, ${btn.unused.length} never used`) : null,
          ]),
          h('section', { class: 'vs-section' }, [
            h('div', { class: 'vs-section-head' }, [h('span', { class: 'vs-section-title' }, 'UI library (M*)'), h('span', { class: 'vs-section-stat' }, `${lib.length} components`)]),
            table(lib),
          ]),
          app.length
            ? h('section', { class: 'vs-section' }, [
                h('div', { class: 'vs-section-head' }, [h('span', { class: 'vs-section-title' }, 'App components (Floto*)'), h('span', { class: 'vs-section-stat' }, `${app.length} components`)]),
                table(app),
              ])
            : null,
          unregistered.length
            ? h('p', { class: 'vs-intro' }, `Also found: the product renders ${unregistered.map((n) => `<${n}>`).join(' and ')}, which the UI library does not register, so they render nothing.`)
            : null,
        ]),
      ])
    }
  },
})

export default {
  title: 'Design System Audit/Overview',
  parameters: { layout: 'fullscreen', controls: { disable: true }, actions: { disable: true } },
  tags: ['!autodocs'],
}

export const Overview_ = {
  name: 'Overview',
  render: () => ({ components: { Overview }, template: '<Overview />' }),
}
