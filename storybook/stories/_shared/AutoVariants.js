/**
 * Builds an "All variants" sheet for a product (Floto*) component from its
 * story meta + the product usage scan (usage.json), so 100+ files don't need
 * hand-written configs.
 *
 *   export const AllVariants = autoVariants(meta, 'FlotoPill')
 *   export const AllVariants = autoVariants(meta, 'FlotoDrawer', { only: ['width', 'closable'] })
 *
 * Sections, in order:
 *   1. extra.sections (hand-made, VariantSheet section format)
 *   2. props the product writes with literal values (usage.json), most-used first
 *   3. Boolean props the component declares but the product never sets (shown red: 0 uses)
 *
 * Every sample is rendered through meta.render when the file has one, so
 * wrappers, mock data and required props keep working; otherwise the
 * component is rendered with meta.args.
 *
 * extra: { sections, only, skip, max = 8, args, intro, auto = true }
 */
import { h, defineComponent, camelize } from 'vue'
import { allVariants, usageOf } from './VariantSheet'

// Props that carry data, not a visual choice: never turned into a section.
const DATA_PROP =
  /^(value|modelValue|open|opened|visible|show|showModal|isOpen|options|items?|id|key|label|text|title|name|url|to|href|src|placeholder|data|resource|row|record|fields?|columns?|rules|defaultValue|scope|filters?|tooltip|icon|colou?r|colou?rCode|module|moduleName|resourceName|searchTerm|query|params|width|height|maxlength|maxLength|min|max|step|precision|page|perPage|zIndex|offset|limit|delay|debounce|tabindex|autocomplete)$|(Id|Ids|Key|Keys|Fn|Api|Text|Label|Title|Message|Url|Class|Classes|Style|Width|Height|Name|Data|Items|Options|Value|Values|Date|Time|Container|Count|Columns|Rules|Placement)$/

const typesOf = (def) => {
  if (!def || def === null) return []
  if (typeof def === 'function' || Array.isArray(def)) return [].concat(def)
  return [].concat(def.type || [])
}
const isBoolProp = (def) => typesOf(def).includes(Boolean)
const isNumProp = (def) => typesOf(def).includes(Number) && !typesOf(def).includes(String)
const primitiveDefault = (def) => {
  if (!def || typeof def !== 'object' || Array.isArray(def)) return isBoolProp(def) ? false : undefined
  const d = def.default
  if (['string', 'number', 'boolean'].includes(typeof d)) return d
  return isBoolProp(def) ? false : undefined
}

function declaredProps(component) {
  const p = component?.props
  if (!p) return null
  if (Array.isArray(p)) return Object.fromEntries(p.map((k) => [camelize(k), null]))
  return Object.fromEntries(Object.entries(p).map(([k, v]) => [camelize(k), v]))
}

/** Sections derived from usage.json + declared props. */
export function autoSections(component, name, { only, skip = [], max = 8 } = {}) {
  const u = usageOf(name)
  const defs = declaredProps(component)
  const out = []
  const taken = new Set(skip.map(camelize))

  for (const [rawProp, vals] of Object.entries(u.props || {})) {
    const prop = camelize(rawProp)
    if (taken.has(prop)) continue
    if (only && !only.includes(prop)) continue
    if (defs && !(prop in defs)) continue // attribute fall-through, not a prop
    if (!only && DATA_PROP.test(prop)) continue
    const def = defs?.[prop]
    const statics = Object.keys(vals).filter((v) => !v.startsWith('('))
    if (!statics.length) continue
    const bool = def !== undefined && def !== null ? isBoolProp(def) : statics.every((v) => v === 'true' || v === 'false')
    let section
    if (bool) {
      // `default: undefined` means "let the inner component decide" (often
      // true, e.g. bordered). If the product only ever writes `false`, the
      // effective default is true.
      const undecided = def && typeof def === 'object' && !Array.isArray(def) && 'default' in def && def.default === undefined
      let dflt = undecided ? undefined : primitiveDefault(def)
      if (dflt === undefined) dflt = statics.includes('false') && !statics.includes('true')
      section = { prop, default: dflt, values: [false, true] }
    } else {
      if (statics.length > 8 || statics.some((v) => v.length > 24 || /\s/.test(v))) continue
      const dflt = primitiveDefault(def)
      const conv = (v) => (isNumProp(def) && v !== '' && !isNaN(+v) ? +v : v)
      const values = [...new Set([...(dflt !== undefined ? [dflt] : []), ...statics.map(conv)])]
      if (values.length < 2) continue
      section = { prop, default: dflt, values, showInvalid: false }
    }
    section.score = statics.reduce((a, v) => a + vals[v], 0)
    out.push(section)
    taken.add(prop)
  }
  out.sort((a, b) => b.score - a.score)

  // Boolean props the component offers but the product never sets.
  if (defs) {
    for (const [prop, def] of Object.entries(defs)) {
      if (taken.has(prop) || (only && !only.includes(prop))) continue
      if (!isBoolProp(def) || DATA_PROP.test(prop)) continue
      out.push({ prop, default: primitiveDefault(def) ?? false, values: [false, true], score: -1 })
      taken.add(prop)
    }
  }
  return out.slice(0, max).map(({ score, ...s }) => s)
}

/** Wraps meta.render (or the plain component) so each sample gets its own args. */
function sampleComponent(meta, baseArgs) {
  const ctx = { argTypes: meta.argTypes || {}, parameters: meta.parameters || {}, globals: {}, viewMode: 'story' }
  return defineComponent({
    name: 'VariantSample',
    inheritAttrs: false,
    setup(_, { attrs }) {
      const args = { ...baseArgs, ...attrs }
      if (meta.render) {
        const opts = meta.render(args, { ...ctx, args })
        const C = typeof opts === 'function' ? { render: opts } : defineComponent(opts)
        return () => h(C)
      }
      const { default: slotText, ...props } = args
      return () => h(meta.component, props, slotText != null ? { default: () => slotText } : undefined)
    },
  })
}

export function autoVariants(meta, name, extra = {}) {
  // Keep every arg: some are required callbacks (fetchFn). Event spies are harmless.
  const baseArgs = { ...(meta.args || {}), ...(extra.args || {}) }
  const Sample = sampleComponent(meta, baseArgs)
  const auto = extra.auto === false ? [] : autoSections(meta.component, name, extra)
  const sections = [...(extra.sections || []), ...auto]
  if (!sections.length) {
    sections.push({ title: 'Default', items: [{ label: 'default', props: {}, count: usageOf(name).uses }] })
  }
  const story = allVariants({
    component: Sample,
    name,
    sections,
    intro:
      extra.intro ??
      'Grey chip = uses in the product code. Red = offered but never used. Sections come from the props the product actually writes.',
    // e.g. inline() for components whose root stretches to the full row.
    wrap: extra.wrap,
  })
  // Story-level parameters some components need (e.g. a mockApi route that
  // the file's other stories set one by one).
  if (extra.parameters) story.parameters = { ...story.parameters, ...extra.parameters }
  return story
}

/** Wraps a sample in a fixed-width box (for components that fill their parent). */
export const box = (width) => (el) => h('div', { style: `width:${width};overflow:hidden` }, [el])
/** Shrinks a sample to its content (for components whose root is a full-width row). */
export const inline = () => (el) => h('div', { style: 'display:inline-flex' }, [el])

/** Item count helper for hand-made sections listing several components. */
export const usesOf = (name) => usageOf(name).uses
