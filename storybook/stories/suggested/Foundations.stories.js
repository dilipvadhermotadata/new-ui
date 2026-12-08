/**
 * Suggested Design System / Foundations: the small set of tokens every
 * proposed component is built from. Each semantic token points at a product
 * CSS variable that already exists, so nothing new has to be themed.
 * "Today" numbers come from scanning the product and the UI library styles
 * (.less, .vue, .css) for distinct values.
 */
import { h } from 'vue'

const TODAY = {
  radius: 55,
  fontSize: 97,
  shadow: 101,
  hex: 380,
  spacing: 35,
  vars: 678,
}

const COLORS = [
  ['Brand', [
    ['color.brand', '--primary', 'Primary actions, links, focus ring, selected state'],
    ['color.brand.subtle', '--primary-faded-bg', 'Selected rows, active menu item'],
  ]],
  ['Text', [
    ['color.text', '--page-text-color', 'Body text, labels, values'],
    ['color.text.secondary', '--neutral-regular', 'Help text, meta, placeholders, icons'],
    ['color.text.disabled', '--button-disabled-text', 'Disabled controls'],
  ]],
  ['Surface & border', [
    ['color.surface', '--page-background-color', 'Page, cards, inputs, dialogs'],
    ['color.surface.subtle', '--neutral-lightest', 'Hover, table header, code, tertiary hover'],
    ['color.border', '--border-color', 'Card, divider, table'],
    ['color.border.input', '--border-color-input', 'Inputs, selects, checkboxes'],
  ]],
  ['Status', [
    ['color.success', '--secondary-green', 'Resolved, success'],
    ['color.warning', '--secondary-orange', 'At risk, warning'],
    ['color.danger', '--secondary-red', 'Error, destructive, breached'],
    ['color.info', '--blue-600', 'Information, links in alerts (subtle bg: --blue-50)'],
  ]],
]

const TYPE = [
  ['text.xs', '12px / 16px · 400', 'Help text, badges, table meta', 12],
  ['text.sm', '13px / 20px · 400', 'Dense tables, secondary info', 13],
  ['text.md', '14px / 20px · 400', 'Body, inputs, buttons (default)', 14],
  ['heading.sm', '16px / 24px · 600', 'Card, drawer and dialog titles', 16],
  ['heading.md', '20px / 28px · 600', 'Page titles', 20],
  ['heading.lg', '24px / 32px · 600', 'Empty states, dashboards', 24],
]

const SPACE = [
  ['space.1', 4, 'Icon to label, chip padding'],
  ['space.2', 8, 'Between related controls'],
  ['space.3', 12, 'Inside controls, list rows'],
  ['space.4', 16, 'Card padding, form rows'],
  ['space.6', 24, 'Between sections, dialog padding'],
  ['space.8', 32, 'Page padding, large gaps'],
]

const RADIUS = [
  ['radius.sm', '4px', 'Buttons, inputs, checkboxes, badges'],
  ['radius.md', '8px', 'Cards, popovers, dialogs, drawers, alerts'],
  ['radius.full', '9999px', 'Avatars, status dots, switches'],
]

const ELEVATION = [
  ['elevation.0', 'none', 'Cards and panels: border only'],
  ['elevation.1', 'var(--shadow-card)', 'Popover, menu, select list, toast'],
  ['elevation.2', '0 8px 24px rgb(0 0 0 / 0.16)', 'Dialog and drawer (with backdrop)'],
]

const CONTROL = [
  ['size.sm', '28px', 'Dense tables and toolbars'],
  ['size.md', '32px', 'Default for every control'],
  ['size.lg', '40px', 'Empty states, onboarding, login'],
  ['icon.xs / sm / md / lg', '12 · 16 · 20 · 24px', 'Icons follow the text size they sit next to'],
]

const kpi = (value, label, kind) =>
  h('div', { class: ['sgo-kpi', kind && `sgo-kpi--${kind}`] }, [h('div', { class: 'sgo-kpi-value' }, value), h('div', { class: 'sgo-kpi-label' }, label)])

const table = (head, rows) =>
  h('table', { class: 'ov-table' }, [
    h('thead', null, h('tr', null, head.map((c) => h('th', null, c)))),
    h('tbody', null, rows.map((r) => h('tr', null, r.map((c) => h('td', null, c))))),
  ])

const Foundations = {
  setup: () => () =>
    h('div', { class: 'sgo' }, [
      h('div', { class: 'sg-eyebrow' }, 'Suggested · new design system'),
      h('h1', null, 'Foundations'),
      h('p', null, 'Every proposed component is built from these tokens and nothing else. Each token is a name for a product CSS variable that already exists, so dark mode and themes keep working. Components never use raw hex values, pixel radii or one-off shadows.'),

      h('div', { class: 'sgo-kpis' }, [
        kpi(`${TODAY.radius} → 3`, 'border-radius values today → radius tokens', 'before'),
        kpi(`${TODAY.fontSize} → 6`, 'font-size values today → type styles', 'before'),
        kpi(`${TODAY.shadow} → 3`, 'box-shadow values today → elevation levels', 'before'),
        kpi(`${TODAY.spacing} → 6`, 'px spacing values today → space scale', 'before'),
      ]),
      h('p', null, `Also today: ${TODAY.hex} distinct hex colours written directly in styles, and ${TODAY.vars} CSS variables. The suggested system uses 13 colour roles.`),

      h('h2', null, 'Colour roles'),
      ...COLORS.flatMap(([group, items]) => [
        h('div', { class: 'sgo-group', style: 'margin:16px 0 8px' }, group),
        h('div', { class: 'sgo-swatches' }, items.map(([name, v, use]) =>
          h('div', { class: 'sgo-swatch' }, [
            h('div', { class: 'sgo-swatch-color', style: `background:var(${v});border-bottom:1px solid var(--border-color)` }),
            h('div', { class: 'sgo-swatch-meta' }, [h('b', null, name), h('div', null, h('code', null, v)), h('div', { style: 'color:var(--neutral-regular);margin-top:4px' }, use)]),
          ])
        )),
      ]),

      h('h2', null, 'Typography'),
      h('p', null, 'One family (the product font), six styles, two weights (400, 600). 500 only for buttons and tabs.'),
      h('div', { class: 'sgo-scale' }, TYPE.map(([name, spec, use, px]) =>
        h('div', { class: 'sgo-scale-row' }, [
          h('code', null, name),
          h('div', { style: `font-size:${px}px;font-weight:${name.startsWith('heading') ? 600 : 400}` }, 'Request #4821 assigned to Network team'),
          h('div', { style: 'font-size:12px;color:var(--neutral-regular)' }, `${spec} · ${use}`),
        ])
      )),

      h('h2', null, 'Spacing'),
      h('p', null, 'A 4px scale. Layout gaps (Stack, Grid gutter) use only these steps.'),
      h('div', { class: 'sgo-scale' }, SPACE.map(([name, px, use]) =>
        h('div', { class: 'sgo-scale-row' }, [h('code', null, `${name} · ${px}px`), h('div', { class: 'sgo-bar', style: `width:${px * 4}px` }), h('div', { style: 'font-size:12px;color:var(--neutral-regular)' }, use)])
      )),

      h('h2', null, 'Radius'),
      h('div', { class: 'sgo-tiles' }, RADIUS.map(([name, v, use]) =>
        h('div', null, [h('div', { class: 'sgo-tile', style: `border-radius:${v === '9999px' ? '44px' : v}` }, h('code', null, `${name} · ${v}`)), h('div', { style: 'font-size:12px;color:var(--neutral-regular);margin-top:6px;width:140px' }, use)])
      )),

      h('h2', null, 'Elevation'),
      h('div', { class: 'sgo-tiles' }, ELEVATION.map(([name, v, use]) =>
        h('div', null, [h('div', { class: 'sgo-tile', style: `border-radius:8px;box-shadow:${v};${v === 'none' ? '' : 'border-color:transparent'}` }, h('code', null, name)), h('div', { style: 'font-size:12px;color:var(--neutral-regular);margin-top:6px;width:140px' }, use)])
      )),

      h('h2', null, 'Sizes'),
      table(['Token', 'Value', 'Use'], CONTROL.map(([a, b, c]) => [h('code', null, a), b, c])),

      h('h2', null, 'Interaction states'),
      table(['State', 'Rule'], [
        ['Hover', 'Background one step lighter or darker (--neutral-lightest on neutral surfaces). Never change size or border width.'],
        ['Focus', '2px --primary ring, 2px offset (buttons) or inset ring on inputs. Only on keyboard focus (:focus-visible).'],
        ['Active / selected', '--primary-faded-bg background with --primary text.'],
        ['Disabled', '--button-disabled-bg / --button-disabled-text, cursor not-allowed. No opacity tricks.'],
        ['Error', '--secondary-red border and message below the field. Never colour alone: add text.'],
      ]),
    ]),
}

export default {
  title: 'Suggested Design System/Foundations',
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', controls: { disable: true } },
}

export const Tokens = { name: 'Foundations', render: () => Foundations }
