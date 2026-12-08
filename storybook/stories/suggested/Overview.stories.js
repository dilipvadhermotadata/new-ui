/**
 * Suggested Design System / Overview: the one page for management.
 * Every number is computed from the specs (stories/_proposed/specs) and the
 * product usage scan (stories/_shared/usage.json).
 */
import { h } from 'vue'
import usage from '../_shared/usage.json'
import { specs, GROUPS } from '../_proposed/suggested'
import { usesOf, usesOfAll } from '../_proposed/helpers'
import { nonVisual, nonVisualNames, unused, thirdParty } from '../_proposed/classification'

const fmt = (n) => n.toLocaleString('en-US')
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const storyHref = (s) => `?path=/story/${slug(`Suggested Design System/${s.group}/${s.title}`)}--spec`

const PRINCIPLES = [
  ['Few variants, clear meaning', 'Emphasis (primary, secondary, tertiary) and tone (default, danger) instead of a colour per variant. If two variants look alike, one goes.'],
  ['Tokens only', 'Colour, type, spacing, radius and elevation come from Foundations. No hex values, no !important overrides, no per-screen classes.'],
  ['One component per job', 'One Select with data presets instead of 20 pickers. One Dialog with sizes instead of per-feature modals.'],
  ['Every state designed', 'Default, hover, focus, active, disabled, loading, error and empty are part of each spec, not left to each screen.'],
  ['Accessible by default', 'Visible keyboard focus, labels on icon-only controls, colour never the only signal, 4.5:1 text contrast.'],
  ['Measured migration', 'Each spec maps today’s props to the new API with real usage counts, so the work can be planned and tracked.'],
]

const PHASES = [
  ['1 · Foundations + quick win', 'Publish the tokens as CSS variables and lint rules (no raw hex, radius, shadow). Optional quick win: a CSS-only consistency pass (same radius, heights, focus ring, no stray shadows) that ships without changing any component code.', 'Low risk, no code changes'],
  ['2 · High-volume components', 'Button, Icon, Tooltip, Stack/Grid, FormField, TextField, Select: the bulk of all usages.', 'Codemods for prop renames'],
  ['3 · Feedback & overlays', 'Alert, Badge, Dialog, Drawer, EmptyState, Loading, Toast.', 'Screen-by-screen review'],
  ['4 · Retire old API', 'Deprecation warnings, then remove old variants and Floto wrappers once usage reaches 0.', 'Track with the usage scan'],
]

const Overview = {
  setup() {
    const all = Object.entries(usage.components)
    const usedComponents = all.filter(([, v]) => v.uses > 0)
    const totalUses = usedComponents.reduce((n, [, v]) => n + v.uses, 0)
    const replaced = new Set(specs.flatMap((s) => s.replaces || []))
    const covered = usesOfAll([...replaced])
    const thirdPartyNames = new Set(thirdParty.map((c) => c.name))
    const notCovered = usedComponents.filter(([n]) => !replaced.has(n) && !nonVisualNames.has(n) && !thirdPartyNames.has(n)).sort((a, b) => b[1].uses - a[1].uses)
    const nonVisualUses = usesOfAll([...nonVisualNames])
    const thirdPartyUses = usesOfAll([...thirdPartyNames])
    const accounted = covered + nonVisualUses + thirdPartyUses
    const usedCount = usedComponents.length
    const replacedUsed = usedComponents.filter(([n]) => replaced.has(n)).length

    return () =>
      h('div', { class: 'sgo' }, [
        h('div', { class: 'sg-eyebrow' }, 'Suggested · new design system'),
        h('h1', null, 'A smaller, consistent design system for ServiceOps'),
        h('p', null, 'Today the product uses many overlapping components and variants, each styled on its own. The suggested system replaces them with a small set of industry-standard components (same model as IBM Carbon, Atlassian, Shopify Polaris and GitHub Primer), built on one set of tokens. Switch the toolbar between CODE (the product today) and CODE SUGGESTED on any component page to compare. On Alert, AutoComplete, Avatar, Badge and Button, DEV shows the developers’ Storybook page and DEV SUGGESTED shows their library made consistent. Both suggested tabs end with the rules: which variant to use for which use case.'),

        h('div', { class: 'sgo-kpis' }, [
          h('div', { class: 'sgo-kpi sgo-kpi--before' }, [h('div', { class: 'sgo-kpi-value' }, `${fmt(usedCount)} → ${fmt(specs.length)}`), h('div', { class: 'sgo-kpi-label' }, `used product components → suggested components (${fmt(replacedUsed)} replaced, ${nonVisual.length} logic-only, ${thirdParty.length} third-party kept)`)]),
          h('div', { class: 'sgo-kpi sgo-kpi--after' }, [h('div', { class: 'sgo-kpi-value' }, notCovered.length ? `${fmt(notCovered.length)} left` : '0 gaps'), h('div', { class: 'sgo-kpi-label' }, notCovered.length ? 'used components still without a decision (listed below)' : 'every used component is replaced, logic-only or third-party')]),
          h('div', { class: 'sgo-kpi' }, [h('div', { class: 'sgo-kpi-value' }, `${accounted === totalUses ? '100' : ((accounted / totalUses) * 100).toFixed(1)}%`), h('div', { class: 'sgo-kpi-label' }, `of all ${fmt(totalUses)} component usages accounted for (${fmt(covered)} replaced + ${fmt(nonVisualUses)} logic-only + ${fmt(thirdPartyUses)} third-party)`)]),
          h('div', { class: 'sgo-kpi sgo-kpi--after' }, [h('div', { class: 'sgo-kpi-value' }, '19 → 4'), h('div', { class: 'sgo-kpi-label' }, 'button variants (plus a danger tone)')]),
        ]),

        h('h2', null, 'Principles'),
        h('div', { class: 'sgo-principles' }, PRINCIPLES.map(([t, d]) => h('div', { class: 'sgo-principle' }, [h('b', null, t), h('span', null, d)]))),

        h('h2', null, 'Component map: today → suggested'),
        h('table', { class: 'ov-table' }, [
          h('thead', null, h('tr', null, ['Group', 'Suggested', 'Replaces today', 'Uses today', 'Today', 'Suggested'].map((c) => h('th', null, c)))),
          h('tbody', null, GROUPS.flatMap((g) =>
            specs.filter((s) => s.group === g).map((s, i) =>
              h('tr', null, [
                h('td', null, i === 0 ? h('span', { class: 'sgo-group' }, g) : ''),
                h('td', null, h('a', { href: storyHref(s), target: '_top' }, h('b', null, s.title))),
                h('td', null, (s.replaces || []).map((r) => h('code', { class: 'sg-old', style: 'margin:0 4px 4px 0;display:inline-block' }, r))),
                h('td', { class: 'ov-num' }, fmt(usesOfAll(s.replaces || []))),
                h('td', { style: 'font-size:12px;color:var(--neutral-regular)' }, s.before),
                h('td', { style: 'font-size:12px' }, s.after),
              ])
            )
          )),
        ]),

        h('h2', null, 'Migration plan'),
        h('table', { class: 'ov-table' }, [
          h('thead', null, h('tr', null, ['Phase', 'Scope', 'Approach'].map((c) => h('th', null, c)))),
          h('tbody', null, PHASES.map((r) => h('tr', null, [h('td', null, h('b', null, r[0])), h('td', null, r[1]), h('td', null, r[2])]))),
        ]),

        notCovered.length
          ? [h('h2', null, 'Still without a decision'), h('p', null, 'Used components not yet in a spec.'), h('table', { class: 'ov-table' }, [h('thead', null, h('tr', null, ["Component","Uses","Files"].map((c) => h('th', null, c)))), h('tbody', null, notCovered.map(([n, v]) => h('tr', null, [h('td', null, h('code', null, n)), h('td', { class: 'ov-num' }, fmt(v.uses)), h('td', { class: 'ov-num' }, fmt(v.files))])))])]
          : null,

        h('h2', null, 'Kept: logic-only components'),
        h('p', null, 'Used, but they draw nothing themselves (loading translations, theme class, keyboard shortcuts). They stay as utilities.'),
        h('table', { class: 'ov-table' }, [h('thead', null, h('tr', null, ["Component","Uses","What it does"].map((c) => h('th', null, c)))), h('tbody', null, nonVisual.map((c) => h('tr', null, [h('td', null, h('code', null, c.name)), h('td', { class: 'ov-num' }, fmt(usesOf(c.name))), h('td', null, c.note)])))]),

        h('h2', null, `Never used: ${unused.length} components to remove`),
        h('p', null, 'Declared in the UI library or registered globally, but used nowhere in the product. They are removed; where the need exists, the suggested component already covers it.'),
        h('table', { class: 'ov-table' }, [h('thead', null, h('tr', null, ["Component","Covered by","Note"].map((c) => h('th', null, c)))), h('tbody', null, unused.map((c) => h('tr', null, [h('td', null, h('code', null, c.name)), h('td', null, c.into ? h('b', null, c.into) : 'Removed'), h('td', null, c.note)])))]),

        h('h2', null, 'Third-party components'),
        h('table', { class: 'ov-table' }, [h('thead', null, h('tr', null, ["Component","Package","Used inside","Note"].map((c) => h('th', null, c)))), h('tbody', null, thirdParty.map((c) => h('tr', null, [h('td', null, h('code', null, c.name)), h('td', null, c.from), h('td', null, h('b', null, c.into)), h('td', null, c.note)])))]),

        h('h2', null, 'Every other component file'),
        h('p', null, ['Shared and module-level components (2,500+ files: screens, panels, feature widgets) are built from the components above. Each one is listed with its uses, its Storybook page and what it is built from in ', h('a', { href: '?path=/story/design-system-audit-all-components--catalogue', target: '_top' }, 'Design System Audit → All components'), '.']),
      ])
  },
}

export default {
  title: 'Suggested Design System/Overview',
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', controls: { disable: true } },
}

export const Summary = { name: 'Overview', render: () => Overview }
