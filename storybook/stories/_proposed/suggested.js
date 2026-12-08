/**
 * "Suggested" mode: the proposed new design system.
 *
 * One file per new component in ./specs/<Id>.js, default export:
 *   id, group, component    'Badge', 'Data display', 'DsBadge'
 *   replaces                product components it replaces: ['MTag', 'FlotoDot']
 *   title, summary          what the new component is
 *   before / after          one-line numbers: "19 variants" → "4 variants × 2 tones"
 *   api                     [{ prop, values, default, note }]
 *   sections                [{ title, hint, grid?, items: [{ label, render: () => VNode }] }]
 *   guidance                { do: [], dont: [] }
 *   migration               [{ from, to, count }]  old usage → new API, with product counts
 *
 * Industry references for the choices: IBM Carbon, Shopify Polaris, Atlassian,
 * Material 3, GitHub Primer.
 */
const modules = import.meta.glob('./specs/*.js', { eager: true })

export const GROUPS = ['Actions', 'Forms', 'Feedback', 'Overlays', 'Data display', 'Navigation', 'Layout']

export const specs = Object.values(modules)
  .map((m) => m.default)
  .filter(Boolean)
  .sort((a, b) => GROUPS.indexOf(a.group) - GROUPS.indexOf(b.group) || a.title.localeCompare(b.title))

const byOld = new Map()
for (const s of specs) for (const old of s.replaces || []) if (!byOld.has(old)) byOld.set(old, s)

/** Spec of the new component that replaces product component `name`. */
// Sheets named after service functions, not components.
const ALIAS = { '@ui/services': 'Toast', 'confirm()': 'Dialog' }
export const suggestedFor = (name) => byOld.get(name) || (ALIAS[name] && specs.find((s) => s.id === ALIAS[name])) || null

/** Spec by new component id ('Button'). */
export const specById = (id) => specs.find((s) => s.id === id) || null
