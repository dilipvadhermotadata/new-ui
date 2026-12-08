/**
 * Suggested Design System / Change log: every UI-library (M*) and global
 * (Floto* …) component, with what changes from Before to Suggested.
 * Same data as the "What changed" box on each sheet (stories/_proposed/changes.js).
 */
import { h, ref, computed } from 'vue'
import catalogue from '../_shared/catalogue.json'
import { changesFor } from '../_proposed/changes'
import { usesOf } from '../_proposed/helpers'
import { screenCount } from '../_shared/LiveScreens'

const fmt = (n) => n.toLocaleString('en-US')
const STATUS = {
  replaced: ['Changed', 'ch-status--changed'],
  removed: ['Removed', 'ch-status--removed'],
  'logic-only': ['No change', 'ch-status--same'],
  'third-party': ['No change', 'ch-status--same'],
  unchanged: ['No change', 'ch-status--same'],
}
const LAYER = { library: 'UI library', global: 'Global' }

const ChangeLog = {
  setup() {
    const rows = catalogue.rows
      .filter((r) => r.layer === 'library' || r.layer === 'global')
      .map((r) => ({ ...r, uses: usesOf(r.name) || r.uses || 0, c: changesFor(r.name) }))
      .sort((a, b) => b.uses - a.uses || a.name.localeCompare(b.name))
    const q = ref('')
    const status = ref('all')
    const open = ref(new Set())
    const shown = computed(() =>
      rows.filter((r) =>
        (status.value === 'all' || STATUS[r.c.status][0] === status.value) &&
        (!q.value || `${r.name} ${r.c.into || ''}`.toLowerCase().includes(q.value.toLowerCase()))
      )
    )
    const count = (label) => rows.filter((r) => STATUS[r.c.status][0] === label).length
    const notesTotal = rows.reduce((n, r) => n + r.c.notes.length, 0)
    const usesChanged = rows.filter((r) => r.c.changed).reduce((n, r) => n + r.uses, 0)
    const toggle = (name) => { const s = new Set(open.value); s.has(name) ? s.delete(name) : s.add(name); open.value = s }

    return () =>
      h('div', { class: 'sgo' }, [
        h('div', { class: 'sg-eyebrow' }, 'Suggested · new design system'),
        h('h1', null, 'Change log: Before → Suggested'),
        h('p', null, 'Every UI-library and global component, and exactly what the suggested design system changes. "Changed" components show each change (old → new) with the number of places in the product. The same note is at the top of each component page in both toolbar modes.'),
        h('div', { class: 'sgo-kpis' }, [
          h('div', { class: 'sgo-kpi' }, [h('div', { class: 'sgo-kpi-value' }, fmt(rows.length)), h('div', { class: 'sgo-kpi-label' }, 'components reviewed')]),
          h('div', { class: 'sgo-kpi sgo-kpi--before' }, [h('div', { class: 'sgo-kpi-value' }, fmt(count('Changed'))), h('div', { class: 'sgo-kpi-label' }, `changed: ${fmt(notesTotal)} individual changes, ${fmt(usesChanged)} product uses`)]),
          h('div', { class: 'sgo-kpi' }, [h('div', { class: 'sgo-kpi-value' }, fmt(count('Removed'))), h('div', { class: 'sgo-kpi-label' }, 'removed (never used)')]),
          h('div', { class: 'sgo-kpi sgo-kpi--after' }, [h('div', { class: 'sgo-kpi-value' }, fmt(count('No change'))), h('div', { class: 'sgo-kpi-label' }, 'no change (logic-only or third-party)')]),
        ]),

        h('div', { style: 'display:flex;gap:8px;align-items:center;margin:20px 0 12px;flex-wrap:wrap' }, [
          h('input', { class: 'ds-cl-search', placeholder: 'Search component…', value: q.value, onInput: (e) => (q.value = e.target.value), style: 'height:32px;padding:0 10px;border:1px solid var(--border-color-input);border-radius:4px;width:240px;font-size:14px;background:var(--page-background-color);color:var(--page-text-color)' }),
          ...['all', 'Changed', 'Removed', 'No change'].map((s) =>
            h('button', { type: 'button', onClick: () => (status.value = s), style: `height:32px;padding:0 12px;border-radius:4px;font-size:13px;cursor:pointer;border:1px solid var(--border-color);background:${status.value === s ? 'var(--primary)' : 'var(--page-background-color)'};color:${status.value === s ? 'var(--primary-button-text)' : 'var(--page-text-color)'}` }, s === 'all' ? `All (${rows.length})` : `${s} (${count(s)})`)
          ),
          h('span', { style: 'font-size:12px;color:var(--neutral-regular)' }, `${shown.value.length} shown`),
        ]),

        h('table', { class: 'ov-table' }, [
          h('thead', null, h('tr', null, ['Component', 'Layer', 'Uses', 'Screens', 'Status', 'Becomes', 'What changes', ''].map((c) => h('th', null, c)))),
          h('tbody', null, shown.value.flatMap((r) => {
            const [label, cls] = STATUS[r.c.status]
            const isOpen = open.value.has(r.name)
            const n = r.c.notes.length
            const main = h('tr', null, [
              h('td', null, h('code', null, r.name)),
              h('td', { style: 'font-size:12px;color:var(--neutral-regular)' }, LAYER[r.layer]),
              h('td', { class: 'ov-num' }, fmt(r.uses)),
              h('td', { class: 'ov-num' }, fmt(screenCount(r.name))),
              h('td', null, h('span', { class: ['ch-status', cls] }, label)),
              h('td', null, r.c.into ? h('b', null, r.c.into) : '—'),
              h('td', { style: 'font-size:12px' }, [
                r.c.headline,
                n ? h('button', { type: 'button', onClick: () => toggle(r.name), style: 'margin-left:8px;border:0;background:none;color:var(--page-link-color);cursor:pointer;font-size:12px;padding:0' }, isOpen ? 'Hide' : `${n} change${n === 1 ? '' : 's'}`) : null,
              ]),
              h('td', null, r.storyId ? h('a', { href: `?path=/story/${r.storyId}&globals=designMode:suggested`, target: '_top', style: 'font-size:12px' }, 'Open') : null),
            ])
            if (!isOpen) return [main]
            return [main, h('tr', null, h('td', { colspan: 8, style: 'background:var(--neutral-lightest)' }, h('ol', { class: 'ch-list' }, r.c.notes.map((x) =>
              h('li', null, [h('span', { class: 'ch-from' }, x.from), h('span', { class: 'ch-arrow' }, '→'), h('code', { class: 'ch-to' }, x.to), x.count ? h('span', { class: 'ch-count' }, `${fmt(x.count)} use${x.count === 1 ? '' : 's'}`) : null])
            ))))]
          })),
        ]),
      ])
  },
}

export default {
  title: 'Suggested Design System/Change log',
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', controls: { disable: true } },
}

export const Log = { name: 'Change log', render: () => ChangeLog }
