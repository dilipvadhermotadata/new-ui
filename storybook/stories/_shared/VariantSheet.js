/**
 * "All variants" sheet: every value a component offers, laid out in labelled
 * sections, each tagged with how often the PRODUCT uses it (from usage.json,
 * produced by scripts/usage-scan.mjs).
 *
 *   export const AllVariants = allVariants({
 *     component: MButton,
 *     name: 'MButton',                       // key in usage.json
 *     slot: 'Button',                        // default slot (string, or (item) => string/VNode)
 *     sections: [
 *       { prop: 'variant', default: 'primary', values: ['primary', 'default', …] },
 *       { title: 'variant + outline', prop: 'variant', default: 'primary', with: { outline: true }, values: […] },
 *       { title: 'Icon-only', items: [{ label: 'primary', props: { shape: 'circle' }, slot: …, count: 412 }] },
 *     ],
 *   })
 *
 * Chips: "829 uses" · "0 uses" (red: offered but never used) ·
 * "not in library" (amber: used in the product but the component does not support it).
 */
import { h, defineComponent, resolveDynamicComponent, ref, onMounted, onBeforeUnmount } from 'vue'
import usage from './usage.json'
import { refinementFor } from './refinements'
import { suggestedFor } from '../_proposed/suggested'
import { renderSuggested, changesBox, useCasesSection } from '../_proposed/SuggestedView'
import { LiveScreens } from './LiveScreens'

const fmt = (n) => n.toLocaleString('en-US')
const pairKey = (a, av, b, bv) => (a < b ? `${a}=${av}|${b}=${bv}` : `${b}=${bv}|${a}=${av}`)

function countFor(u, section, value) {
  if (!u) return null
  // A prop the product never writes: every use gets the default.
  const vals = u.props?.[section.prop] ?? { '(not set)': u.uses }
  const isDefault = section.default !== undefined && String(value) === String(section.default)
  if (!section.with) {
    return (vals[String(value)] || 0) + (isDefault ? vals['(not set)'] || 0 : 0)
  }
  // Combination: value of `prop` together with every `with` prop
  const [[wp, wv]] = Object.entries(section.with)
  const pairs = u.pairs || {}
  let n = pairs[pairKey(section.prop, value, wp, String(wv))] || 0
  if (isDefault) {
    // uses that set the `with` prop but not `prop` at all
    const withTotal = u.props?.[wp]?.[String(wv)] || 0
    const withAnyProp = Object.entries(pairs)
      .filter(([k]) => k.split('|').includes(`${wp}=${wv}`) && k.split('|').some((p) => p.startsWith(section.prop + '=')))
      .reduce((a, [, c]) => a + c, 0)
    n += Math.max(0, withTotal - withAnyProp)
  }
  return n
}

const chip = (count, invalid) => {
  if (count === null || count === undefined) return null
  const cls = invalid ? 'vs-chip vs-chip--warn' : count === 0 ? 'vs-chip vs-chip--zero' : 'vs-chip'
  const text = invalid ? `${fmt(count)} use${count === 1 ? "" : "s"} · not in library` : `${fmt(count)} use${count === 1 ? '' : 's'}`
  return h('span', { class: cls }, text)
}

/** After mode: the consistent style a cell becomes. */
const mapChip = (target) => (target ? h('span', { class: 'vs-chip vs-chip--map' }, `→ ${target}`) : null)

/** Before: inconsistencies found. After: what the consistent system changes. */
function notesBox(r, after) {
  if (!r) {
    return after ? h('div', { class: 'vs-notes vs-notes--after' }, [h('div', { class: 'vs-notes-title' }, 'After'), h('div', null, 'No refinement proposed yet: shown as today.')]) : null
  }
  const list = after ? r.changes : r.issues
  if (!list?.length) return null
  return h('div', { class: ['vs-notes', after ? 'vs-notes--after' : 'vs-notes--before'] }, [
    h('div', { class: 'vs-notes-title' }, after ? 'After: what the consistent design system changes' : 'Before: inconsistencies found in the product'),
    h('ul', null, list.map((t) => h('li', null, t))),
  ])
}

function renderSlot(slot, item) {
  const s = item.slot !== undefined ? item.slot : slot
  if (s === undefined || s === null) return undefined
  if (typeof s === 'function') return () => s(item)
  if (typeof s === 'string' && s.includes('<')) {
    const C = defineComponent({ template: s })
    return () => h(C)
  }
  return () => s
}

export function allVariants({ component, name, sections, slot, base = {}, wrap, intro }) {
  const u = usage.components[name]
  const built = sections.map((section) => ({
    section,
    items: section.items
      ? section.items.map((it) => ({ ...it, count: it.count !== undefined ? it.count : null }))
      : [
          ...section.values.map((v) => ({
            label: String(v),
            props: { ...section.with, [section.prop]: v },
            count: countFor(u, section, v),
          })),
          // values the product writes that the component does not offer
          ...Object.entries((u && !section.with && u.props?.[section.prop]) || {})
            .filter(([v]) => !v.startsWith('(') && !section.values.map(String).includes(v) && !(section.hideInvalid || []).includes(v))
            .filter(() => section.showInvalid !== false)
            .map(([v, c]) => ({ label: v, props: { ...section.with, [section.prop]: v }, count: c, invalid: true })),
        ],
  }))
  // Numbers for the audit overview page: options offered vs used.
  const counted = built.flatMap((b) => b.items.filter((i) => i.count !== null).map((i) => ({ ...i, section: b.section.title || b.section.prop })))
  const groupBy = (list, f) =>
    list.reduce((acc, i) => ((acc[i.section] ??= []).push(f(i)), acc), {})
  const summary = {
    name,
    uses: u?.uses || 0,
    files: u?.files || 0,
    offered: counted.filter((i) => !i.invalid).length,
    used: counted.filter((i) => !i.invalid && i.count > 0).length,
    unused: counted.filter((i) => !i.invalid && i.count === 0).map((i) => i.label),
    invalid: counted.filter((i) => i.invalid).map((i) => `${i.label} (${i.count})`),
    unusedBySection: groupBy(counted.filter((i) => !i.invalid && i.count === 0), (i) => i.label),
    invalidBySection: groupBy(counted.filter((i) => i.invalid), (i) => `${i.label} (${i.count})`),
    sections: built.filter((b) => b.items.some((i) => i.count !== null)).map((b) => ({
      title: b.section.title || b.section.prop,
      offered: b.items.filter((i) => !i.invalid).length,
      used: b.items.filter((i) => !i.invalid && i.count > 0).length,
    })),
  }
  const Sheet = defineComponent({
    name: 'VariantSheet',
    props: { mode: { type: String, default: 'before' } },
    setup(sheetProps) {
      const ref_ = refinementFor(name)
      // Follow the toolbar switch live: Storybook does not re-run setup when
      // globals change, but the decorator updates html[data-design].
      const mode = ref(document.documentElement.getAttribute('data-design') || sheetProps.mode)
      let observer
      onMounted(() => {
        observer = new MutationObserver(() => (mode.value = document.documentElement.getAttribute('data-design') || 'before'))
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-design'] })
      })
      onBeforeUnmount(() => observer?.disconnect())
      return () => {
        // Suggested mode: the proposed new component, if a spec exists.
        const header = h('div', { class: 'vs-header' }, [
          h('div', { class: 'vs-title' }, [h('code', null, `<${name}>`)]),
          u
            ? h('div', { class: 'vs-total' }, `Used ${fmt(u.uses)} times in ${fmt(u.files)} product files`)
            : h('div', { class: 'vs-total vs-total--zero' }, 'Not used anywhere in the product'),
          intro ? h('div', { class: 'vs-intro' }, intro) : null,
          changesBox(name, mode.value),
          // Every live product screen that shows it (same place in Before and Suggested).
          h(LiveScreens, { name }),
        ])
        // Same header in both modes; in Suggested the rest of the page is the new component.
        const spec = mode.value === 'suggested' ? suggestedFor(name) : null
        if (spec) return renderSuggested(spec, name, header)
        const after = mode.value === 'after' || mode.value === 'suggested'
        // Same use-case rows as Suggested mode, showing today's components.
        const useCases = mode.value !== 'suggested' && suggestedFor(name) ? useCasesSection(suggestedFor(name), 'before', name) : null
        const issues = mode.value === 'suggested' ? null : notesBox(ref_, false)
        const blocks = built.map(({ section, items }) => {
          const usedN = items.filter((i) => i.count > 0 && !i.invalid).length
          const offered = items.filter((i) => !i.invalid).length
          const heading = h('div', { class: 'vs-section-head' }, [
            h('span', { class: 'vs-section-title' }, section.title || section.prop),
            section.hint ? h('span', { class: 'vs-section-hint' }, section.hint) : null,
            items.some((i) => i.count !== null)
              ? h('span', { class: 'vs-section-stat' }, `${usedN} of ${offered} used`)
              : null,
          ])
          const cells = items.map((item) => {
            const props = { ...base, ...section.props, ...item.props }
            const el = h(resolveDynamicComponent(item.component || section.component || component), props, renderSlot(section.slot ?? slot, item))
            const body = (item.wrap || section.wrap || wrap) ? (item.wrap || section.wrap || wrap)(el, item) : el
            return h('div', { class: ['vs-cell', item.invalid && 'vs-cell--invalid', item.count === 0 && 'vs-cell--zero'] }, [
              h('div', { class: 'vs-sample' }, [body]),
              h('div', { class: 'vs-label' }, item.label),
              chip(item.count, item.invalid),
              after && ref_?.map ? mapChip(ref_.map({ props: { ...section.props, ...item.props }, item, section })) : null,
            ])
          })
          return h('section', { class: 'vs-section' }, [heading, h('div', { class: 'vs-grid' }, cells)])
        })
        return h('div', { class: 'vs-sheet' }, [header, useCases, issues ? h('div', { class: 'vs-section' }, [issues]) : null, ...blocks])
      }
    },
  })
  return {
    name: 'All variants',
    parameters: { layout: 'fullscreen', controls: { disable: true }, actions: { disable: true }, variantSummary: summary },
    render: (_args, ctx) => ({
      components: { Sheet },
      setup: () => ({ mode: ctx.globals?.designMode === 'after' ? 'after' : 'before' }),
      template: '<div class="vs-page"><Sheet :mode="mode" /></div>',
    }),
  }
}

/** Total uses for a component, for headings and overview tables. */
export const usageOf = (name) => usage.components[name] || { uses: 0, files: 0, props: {} }
export { usage }
