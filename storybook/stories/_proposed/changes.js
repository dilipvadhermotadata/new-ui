/**
 * "What changed" for every product component, Before → Suggested.
 *
 *   changesFor('MTag') → {
 *     status:  'replaced' | 'removed' | 'logic-only' | 'third-party' | 'unchanged',
 *     changed: true | false,
 *     into:    'Badge',            the suggested component it becomes (or null)
 *     headline, why,
 *     notes:   [{ from, to, count }]   the concrete changes, with product counts
 *   }
 *
 * Built from the specs (stories/_proposed/specs: summary, before/after,
 * migration rows) and classification.js, so a component never has a hand-written
 * note that can drift from its spec.
 */
import { suggestedFor } from './suggested'
import { nonVisual, unused, thirdParty } from './classification'
import { usesOf } from './helpers'

const firstSentence = (s = '') => (s.match(/^.*?[.!?](\s|$)/) || [s])[0].trim()
const mentions = (text, name) => new RegExp(`(^|[^\\w])${name}([^\\w]|$)`).test(text)

/** Migration rows that belong to `name` inside a spec that replaces several components. */
function rowsFor(spec, name) {
  const rows = spec.migration || []
  const own = rows.filter((r) => mentions(r.from, name))
  // The spec's main component (first in replaces) also owns the prop-level rows
  // that don't name any component ("variant: primary · …").
  if (name === spec.replaces?.[0]) {
    const others = (spec.replaces || []).slice(1)
    const generic = rows.filter((r) => !own.includes(r) && !others.some((o) => mentions(r.from, o)) && !/^<\w/.test(r.from))
    return [...own, ...generic]
  }
  return own
}

export function changesFor(name) {
  const spec = suggestedFor(name)
  if (spec) {
    let notes = rowsFor(spec, name)
    if (!notes.length && spec.id === 'Select') {
      // Domain pickers: the component goes away, its data loading becomes an
      // options adapter for the one Select ("FlotoImpactPicker" → impactOptions).
      const domain = name.replace(/^Floto/, '').replace(/(Picker|Selector|Input)$/, '')
      const key = domain.charAt(0).toLowerCase() + domain.slice(1)
      notes = [
        { from: `<${name}>`, to: `<Select :options="${key}Options">`, count: usesOf(name) },
        { from: `its own trigger, menu and loading code`, to: `use${domain}Options() data adapter`, count: 0 },
      ]
    }
    if (!notes.length) notes = [{ from: `<${name}>`, to: `<${spec.title}> (${spec.component ? `<${spec.component}>` : 'suggested'})`, count: usesOf(name) }]
    return {
      status: 'replaced',
      changed: true,
      into: spec.title,
      component: spec.component,
      headline: `Replaced by ${spec.title}${spec.component ? ` <${spec.component}>` : ''}.`,
      today: spec.before,
      suggested: spec.after,
      why: firstSentence(spec.summary),
      notes,
    }
  }
  const u = unused.find((c) => c.name === name)
  if (u) {
    return {
      status: 'removed',
      changed: true,
      into: u.into,
      headline: u.into ? `Removed: never used. ${u.into} covers it.` : 'Removed: never used.',
      why: u.note,
      notes: [{ from: `<${name}> (0 uses)`, to: u.into ? `covered by ${u.into}` : 'deleted', count: 0 }],
    }
  }
  const nv = nonVisual.find((c) => c.name === name)
  if (nv) {
    return { status: 'logic-only', changed: false, into: null, headline: 'No changes: it draws no UI of its own.', why: nv.note, notes: [] }
  }
  const tp = thirdParty.find((c) => c.name === name)
  if (tp) {
    return { status: 'third-party', changed: false, into: tp.into, headline: `No changes: third-party (${tp.from}), used inside ${tp.into}.`, why: tp.note, notes: [] }
  }
  return { status: 'unchanged', changed: false, into: null, headline: 'No changes.', why: '', notes: [] }
}

export const STATUS_LABEL = {
  replaced: 'Changed',
  removed: 'Removed',
  'logic-only': 'No change',
  'third-party': 'No change',
  unchanged: 'No change',
}
