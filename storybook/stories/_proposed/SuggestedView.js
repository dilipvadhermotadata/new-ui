/**
 * Renders a "Suggested" spec (stories/_proposed/suggested.js): the proposed
 * new component, its API, visual matrix, states, guidance and migration.
 */
import { h } from 'vue'
import { usesOfAll } from './helpers'
import { changesFor, STATUS_LABEL } from './changes'
import { rulesFor } from './rules'
import { rulesSection } from './RulesView'

const fmt = (n) => n.toLocaleString('en-US')

export function renderSuggested(spec, name = null, sheetHeader = null) {
  const total = usesOfAll(spec.replaces || (name ? [name] : []))
  const specHeader = h('div', { class: sheetHeader ? 'vs-section sg-spec-head' : 'vs-header' }, [
      h('div', { class: 'sg-eyebrow' }, 'Suggested · new design system'),
      h('div', { class: 'vs-title' }, [h('code', null, spec.title), spec.component ? h('span', { class: 'sg-replaces' }, `<${spec.component}>`) : null]),
      h('div', { class: 'sg-replaces-row' }, [
        h('span', { class: 'sg-replaces-label' }, 'Replaces'),
        ...(spec.replaces?.length ? spec.replaces : spec.replacesText ? [] : [name]).map((r) => h('code', { class: ['sg-old', r === name && 'sg-old--current'] }, `<${r}>`)),
        spec.replaces?.length || !spec.replacesText
          ? h('span', { class: 'sg-replaces-total' }, `${fmt(usesOfAll(spec.replaces || [name]))} uses in the product today`)
          : h('span', { class: 'sg-replaces-total' }, spec.replacesText),
      ]),
      h('div', { class: 'vs-intro' }, spec.summary),
      h('div', { class: 'sg-compare' }, [
        h('div', { class: 'sg-compare-cell sg-compare-cell--before' }, [h('div', { class: 'sg-compare-label' }, 'Today'), h('div', null, spec.before)]),
        h('div', { class: 'sg-arrow', 'aria-hidden': 'true' }, '→'),
        h('div', { class: 'sg-compare-cell sg-compare-cell--after' }, [h('div', { class: 'sg-compare-label' }, 'Suggested'), h('div', null, spec.after)]),
      ]),
  ])
  return h('div', { class: 'vs-sheet sg-sheet' }, [
    // On a product sheet: the same header and use-case rows as Before, then the new component.
    ...(sheetHeader ? [sheetHeader, useCasesSection(spec, 'suggested', name), specHeader] : [specHeader, useCasesSection(spec, 'suggested', name)]),

    ...spec.sections.map((s) =>
      h('section', { class: 'vs-section' }, [
        h('div', { class: 'vs-section-head' }, [h('span', { class: 'vs-section-title' }, s.title), s.hint ? h('span', { class: 'vs-section-hint' }, s.hint) : null]),
        h(
          'div',
          { class: ['vs-grid', s.grid === 'tone' && 'sg-grid-tone'] },
          s.items.map((it) => h('div', { class: 'vs-cell' }, [h('div', { class: 'vs-sample' }, [it.render()]), h('div', { class: 'vs-label' }, it.label)]))
        ),
      ])
    ),

    h('section', { class: 'vs-section' }, [
      h('div', { class: 'vs-section-head' }, [h('span', { class: 'vs-section-title' }, 'API')]),
      h('table', { class: 'ov-table' }, [
        h('thead', null, h('tr', null, ['Prop', 'Values', 'Default', 'When to use'].map((c) => h('th', null, c)))),
        h('tbody', null, spec.api.map((r) => h('tr', null, [h('td', null, h('code', null, r.prop)), h('td', null, r.values), h('td', null, h('code', null, r.default)), h('td', null, r.note)]))),
      ]),
    ]),

    spec.guidance
      ? h('section', { class: 'vs-section' }, [
          h('div', { class: 'vs-section-head' }, [h('span', { class: 'vs-section-title' }, 'Usage')]),
          h('div', { class: 'sg-guidance' }, [
            h('div', { class: 'sg-do' }, [h('div', { class: 'sg-guidance-title' }, 'Do'), h('ul', null, spec.guidance.do.map((t) => h('li', null, t)))]),
            h('div', { class: 'sg-dont' }, [h('div', { class: 'sg-guidance-title' }, 'Don’t'), h('ul', null, spec.guidance.dont.map((t) => h('li', null, t)))]),
          ]),
        ])
      : null,

    spec.migration
      ? h('section', { class: 'vs-section' }, [
          h('div', { class: 'vs-section-head' }, [
            h('span', { class: 'vs-section-title' }, 'Migration: today → suggested'),
            h('span', { class: 'vs-section-stat' }, `${fmt(total)} product usages to migrate`),
          ]),
          h('table', { class: 'ov-table' }, [
            h('thead', null, h('tr', null, ['Today in the product', 'Becomes', 'Uses'].map((c) => h('th', null, c)))),
            h('tbody', null, spec.migration.map((r) => h('tr', null, [h('td', null, r.from), h('td', null, h('code', null, r.to)), h('td', { class: 'ov-num' }, fmt(r.count || 0))]))),
          ]),
        ])
      : null,

    // Rules, last. On a product sheet they are the component's own last story (rulesStory), so only here on spec pages.
    !sheetHeader && rulesFor(spec.id)?.code ? rulesSection(rulesFor(spec.id).code, 'code') : null,
  ])
}

/** Shown in Suggested mode for components that have no spec yet. */
export const suggestedPending = () =>
  h('div', { class: 'vs-notes sg-pending' }, [
    h('div', { class: 'vs-notes-title' }, 'Suggested: no new component for this one'),
    h('div', null, 'This stays a product component. It is rebuilt from the suggested components (Button, Select, Badge …), so it is shown here with the consistent styling.'),
  ])

/** A story that shows a spec in every mode (Suggested Design System section). */
export const suggestedStory = (spec) => ({
  name: spec.title,
  parameters: { layout: 'fullscreen', controls: { disable: true } },
  render: () => ({ setup: () => () => renderSuggested(spec) }),
})

/**
 * "What changed" note for one product component, shown on its sheet in both
 * toolbar modes (data from changes.js).
 *   before:    (CODE tab) states that it is the product code as it is, and previews the change
 *   suggested: "No changes" or the numbered list of changes with product counts
 */
export function changesBox(name, mode) {
  const c = changesFor(name)
  const n = c.notes.length
  if (mode !== 'suggested') {
    return h('div', { class: 'ch-box ch-box--before' }, [
      h('div', { class: 'ch-title' }, [h('span', { class: 'ch-pill ch-pill--today' }, 'CODE'), 'The product code today. Nothing is changed on this tab.']),
      h('div', { class: 'ch-line' }, c.changed
        ? [h('b', null, 'In CODE SUGGESTED: '), `${c.headline} ${n} change${n === 1 ? '' : 's'}. Switch to CODE SUGGESTED to review them.`]
        : [h('b', null, 'In CODE SUGGESTED: '), c.headline]),
    ])
  }
  return h('div', { class: ['ch-box', c.changed ? 'ch-box--changed' : 'ch-box--same'] }, [
    h('div', { class: 'ch-title' }, [
      h('span', { class: ['ch-pill', c.changed ? 'ch-pill--changed' : 'ch-pill--same'] }, STATUS_LABEL[c.status]),
      c.changed ? `What changed for <${name}>: ${n} change${n === 1 ? '' : 's'}` : `No changes for <${name}>`,
    ]),
    h('div', { class: 'ch-line' }, c.headline),
    c.today ? h('div', { class: 'ch-line' }, [h('b', null, 'Today: '), c.today, h('b', null, '  →  Suggested: '), c.suggested]) : null,
    n
      ? h('details', { class: 'ch-details' }, [h('summary', null, `Developer details: ${n} code change${n === 1 ? '' : 's'} (old prop → new prop)`), h('ol', { class: 'ch-list' }, c.notes.map((r) =>
          h('li', null, [h('span', { class: 'ch-from' }, r.from), h('span', { class: 'ch-arrow' }, '→'), h('code', { class: 'ch-to' }, r.to), r.count ? h('span', { class: 'ch-count' }, `${fmt(r.count)} use${r.count === 1 ? '' : 's'}`) : null])
        ))])
      : null,
    c.why ? h('div', { class: 'ch-why' }, [h('b', null, 'Why: '), c.why]) : null,
  ])
}

/**
 * Use-case rows: the SAME rows, in the same place, in both toolbar modes. Only
 * the component in each row (and its status) switches:
 *   before:    the real product component today, status "Today" + todayNote
 *   suggested: the suggested component, status "Changed" + change, or "No change"
 *   spec.useCases = [{ title, where, today, suggested, todayNote, change, same, count }]
 */
/** Rows for one product component: rows tagged from: [name], else the spec's untagged rows (main component) or all rows. */
export function useCasesFor(spec, name) {
  const all = spec.useCases || []
  if (!name) { const main = all.filter((u) => !u.from); return main.length ? main : all }
  const own = all.filter((u) => u.from?.includes(name))
  if (own.length) return own
  if (name === spec.replaces?.[0]) { const main = all.filter((u) => !u.from); if (main.length) return main }
  return all
}

export function useCasesSection(spec, mode = 'suggested', name = null) {
  const rows = useCasesFor(spec, name)
  if (!rows.length) return null
  const sug = mode === 'suggested'
  const changed = rows.filter((u) => !u.same).length
  // A component with no rows of its own shows the general rows of the spec it moves into.
  const general = name && spec.replaces?.length && name !== spec.replaces[0] && !rows.some((u) => u.from?.includes(name))
  return h('section', { class: 'vs-section uc-section' }, [
    h('div', { class: 'vs-section-head' }, [
      h('span', { class: 'vs-section-title' }, general ? `Use cases: ${spec.title} in general` : 'Use cases'),
      h('span', { class: 'vs-section-hint' }, sug
        ? `Suggested: ${changed} of ${rows.length} use cases change, ${rows.length - changed} stay the same. Switch to CODE to compare row by row.`
        : 'CODE: how each use case looks in the product today. Switch to CODE SUGGESTED to see the same rows.'),
    ]),
    general
      ? h('div', { class: 'vs-section-hint', style: 'margin:-4px 0 10px' }, `<${name}> becomes part of ${spec.title}. These rows show how ${spec.title} changes across the product; they are the same in both tabs.`)
      : null,
    h('div', { class: 'uc-table' }, [
      h('div', { class: 'uc-row uc-row--head' }, ['Use case', sug ? 'Suggested' : 'Today', sug ? 'What changes' : 'What you see today', 'Places'].map((c) => h('div', null, c))),
      ...rows.map((u) =>
        h('div', { class: 'uc-row' }, [
          h('div', { class: 'uc-case' }, [h('b', null, u.title), u.where ? h('div', { class: 'uc-where' }, u.where) : null]),
          h('div', { class: ['uc-cell', sug ? 'uc-suggested' : 'uc-today'] }, [sug ? u.suggested() : u.today()]),
          h('div', { class: 'uc-change' }, sug
            ? [h('span', { class: ['ch-status', u.same ? 'ch-status--same' : 'ch-status--changed'] }, u.same ? 'No change' : 'Changed'), h('div', null, u.same ? (u.change || 'Looks and works the same.') : u.change)]
            : [h('span', { class: 'ch-status ch-status--today' }, 'Today'), h('div', null, u.todayNote || '')]),
          h('div', { class: 'uc-count' }, u.count ? fmt(u.count) : '—'),
        ])
      ),
    ]),
  ])
}
