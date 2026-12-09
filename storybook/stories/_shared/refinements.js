/**
 * Before → After refinements, per component (key = usage.json name).
 *
 *   issues   — inconsistencies found in the product today (shown in Before)
 *   changes  — what the consistent design system does instead (shown in After)
 *   map(item) — for a sheet cell, the consistent style it becomes in After
 *               (item.props = the props that cell renders with). Return a
 *               string, or null when nothing changes.
 *
 * Visual side of each refinement lives in stories/_shared/after.css.
 * Rule for this proposal: nothing is removed. Old values keep working and are
 * drawn as one of the consistent styles; they can be deprecated later.
 */

const BUTTON_VARIANT = {
  primary: 'Primary',
  'primary-alt': 'Primary',
  success: 'Primary',
  default: 'Secondary',
  outline: 'Secondary',
  dashed: 'Secondary',
  warning: 'Secondary',
  info: 'Secondary',
  transparent: 'Ghost',
  text: 'Ghost',
  ghost: 'Ghost',
  neutral: 'Subtle',
  'neutral-light': 'Subtle',
  'neutral-lighter': 'Subtle',
  'neutral-lightest': 'Subtle',
  icon: 'Subtle',
  'card-action': 'Subtle',
  error: 'Danger',
  link: 'Link',
}

export const refinements = {
  MButton: {
    issues: [
      '19 visual variants (16 in the UI library, 2 more only in product CSS, plus Ant "ghost"). 4 are never used, 3 are used twice or less.',
      'Hover is inconsistent: primary glows with a shadow, while neutral-lighter and transparent have no hover state at all.',
      'Shadow is on by default, but 618 buttons switch it off by hand.',
      'Corners differ: 4px default, fully round with shape="round", 4px circle buttons. 37 buttons set "rounded" by hand.',
      'Invalid values in the code: size sm/lg/xs, shape square, variant secondary, and type="primary" (15×). They silently do nothing.',
      '274 buttons override the design with !important utility classes.',
    ],
    changes: [
      'Six styles: Primary · Secondary · Ghost · Subtle · Danger · Link. Every old variant maps onto one (see the → chips).',
      'Every style has a visible hover, and one focus ring (2px primary, offset 2px).',
      'No shadows. One radius (4px). Circle only for icon-only buttons.',
      'Two heights: small 28px, default 32px ("large" was never used and becomes default).',
      'Outline on any variant = Secondary; error + outline = Danger outline.',
      'Disabled looks the same for every style.',
    ],
    map({ props }) {
      if ('shadow' in props) return 'no shadow'
      if ('type' in props && !('variant' in props)) {
        return ['button', 'submit', 'reset'].includes(props.type) ? null : 'ignored: style comes from variant'
      }
      if ('size' in props && !('variant' in props)) {
        return ['small', 'sm', 'xs'].includes(props.size) ? 'small · 28px' : 'default · 32px'
      }
      if ('shape' in props && !('variant' in props)) {
        return props.shape === 'circle' ? 'circle (icon only)' : '4px radius'
      }
      const v = props.variant ?? 'primary'
      if (props.outline) {
        if (v === 'error') return 'Danger outline'
        return BUTTON_VARIANT[v] === 'Link' || BUTTON_VARIANT[v] === 'Ghost' ? BUTTON_VARIANT[v] : 'Secondary'
      }
      if (props.danger) return 'Danger'
      return BUTTON_VARIANT[v] || 'Primary'
    },
  },
}

/**
 * map helper: first prop of the cell found in `rules` decides the target.
 * rules[prop] is an object { value: target } or a function (value, props) => target.
 */
const byProp = (rules) => ({ props }) => {
  for (const [prop, rule] of Object.entries(rules)) {
    if (!(prop in props)) continue
    const v = props[prop]
    const r = typeof rule === 'function' ? rule(v, props) : rule[String(v)]
    if (r !== undefined) return r
  }
  return null
}

/* Shared rules of the proposal ("After"), used by several components:
 *   radius   4px controls (buttons, inputs, selects, tooltips) · 8px surfaces
 *            (cards, modals, drawers, popovers, menus) · full for tags/pills
 *   heights  28px small · 32px default (large becomes default)
 *   shadow   none on controls and cards; one elevation for floating surfaces
 *   focus    2px primary ring, offset 2px
 */
const CONTROL_SIZE = (v) => (['small', 'sm', 'xs'].includes(v) ? 'small · 28px' : 'default · 32px')

const ICON_SIZE = {
  xs: 'xs · 12px', sm: 'sm · 14px', small: 'sm · 14px', md: 'md · 16px', m: 'md · 16px', '1x': 'md · 16px',
  lg: 'lg · 20px', '20px': 'lg · 20px', xl: 'xl · 24px', '2x': 'xl · 24px',
  '2xl': '2xl · 32px', '3x': '2xl · 32px', '4x': '2xl · 32px', '5x': 'illustration', '10x': 'illustration',
}

Object.assign(refinements, {
  MIcon: {
    issues: [
      '15 different size values are written (xs, sm, md, lg, xl, 2xl, 1x, 2x, 3x, 4x, 5x, 10x, 20px, small, m). Five of them are not mapped by MIcon, so Lucide glyphs fall back to 1rem.',
      'Two icon families (Font Awesome + Lucide) and several Font Awesome weights (fal, fas). far has no glyphs registered and fad has only one.',
      'variant="default" is written 16 times but is not a prop.',
    ],
    changes: [
      'One size scale: xs 12 · sm 14 · md 16 · lg 20 · xl 24 · 2xl 32 px. Every old value maps onto it (see → chips). 5x/10x become an illustration, not an icon.',
      'One family and weight for UI icons (Lucide, stroke 2). Font Awesome only where no Lucide glyph exists, light weight.',
      'Icons take the text colour by default. No per-icon colours outside status meaning.',
    ],
    map: byProp({
      size: (v) => ICON_SIZE[v] || 'md · 16px',
      type: (v) => (v === 'fal' ? 'Lucide / light' : 'Lucide / light (was ' + v + ')'),
      strokeWidth: () => 'stroke 2',
      variant: () => 'removed: not a prop',
    }),
  },

  MTag: {
    issues: [
      'closable is on by default, but 90 of 97 tags switch it off.',
      '8 variants in the code, but the product uses mostly neutral-lighter (25) and dynamic colours (21). variant="primary" and color="primary" render invisible text.',
      'Corners differ: square by default, rounded on 7 tags. size (3) and disabled (1) are written but are not props.',
    ],
    changes: [
      'Tags become status pills with 6 tones: neutral · primary · success · warning · danger · info. Every old variant maps onto one.',
      'Not closable by default. Opt in with closable.',
      'One shape (pill) and one height (22px). Text always readable on its tone.',
    ],
    map: byProp({
      confirmable: (v) => (String(v) === 'true' ? 'asks before closing (opt-in)' : undefined),
      variant: { none: 'neutral', 'dropdown-trigger': 'neutral', default: 'neutral', 'neutral-lighter': 'neutral', neutral: 'neutral', orange: 'warning', warning: 'warning', success: 'success', error: 'danger', danger: 'danger', primary: 'primary', info: 'info' },
      color: (v) => {
        const tone = { primary: 'primary', success: 'success', green: 'success', warning: 'warning', orange: 'warning', error: 'danger', red: 'danger', info: 'info', blue: 'info', default: 'neutral' }[v]
        return tone ? 'tone: ' + tone : 'tone: neutral (no free colours)'
      },
      closable: (v) => (String(v) === 'true' ? 'closable (opt-in)' : 'not closable (new default)'),
      rounded: () => 'pill (always)',
      size: () => 'one height · 22px',
    }),
  },

  MInput: {
    issues: [
      '228 of 235 inputs are the default size, and large is used 3 times.',
      'Clear button is written two ways: allowClear (18) and clearable (2, does nothing). Read-only is written two ways: readOnly (4) and readonly (5).',
      'loading (1) is written but is not a prop.',
    ],
    changes: [
      'Two heights: small 28px, default 32px. 4px radius, 1px border token, one focus ring (primary border).',
      'One prop name each: allowClear and readOnly. The old spellings map onto them.',
    ],
    map: byProp({
      size: CONTROL_SIZE,
      clearable: () => 'allowClear',
      readonly: () => 'readOnly',
      loading: () => 'removed: not a prop',
    }),
  },

  MSwitch: {
    issues: [
      '203 of 345 switches are written as small, and 128 more set the size dynamically. The default size is the exception.',
      'Only one switch shows ON/OFF labels. loading is never used.',
    ],
    changes: ['small becomes the default size for switches in lists and settings. The default size stays for forms.', 'No text labels inside the switch: the label sits beside it.'],
    map: byProp({ size: (v) => (v === 'small' ? 'default (new)' : 'form size'), checkedChildren: () => 'label beside the switch', unCheckedChildren: () => 'label beside the switch' }),
  },

  MTooltip: {
    issues: [
      '9 placements are written, but 846 of 1,061 tooltips use the default (top).',
      'Hover delay is set by hand in some places (0.4s) and not in others.',
    ],
    changes: ['Four placements: top (default) · bottom · left · right. Corner placements map to their side.', 'One hover delay (0.3s), one max width (240px), 4px radius, 12px text.'],
    map: byProp({ placement: (v) => (v.startsWith('top') ? 'top' : v.startsWith('bottom') ? 'bottom' : v.startsWith('left') ? 'left' : v.startsWith('right') ? 'right' : v) }),
  },

  MPopover: {
    issues: ['trigger="" (5) and trigger="manual" (1) are not valid triggers.', '6 of 12 placements are used. bottomRight is the norm (41 of 91).'],
    changes: ['Two triggers: click (default) and hover. One surface: 8px radius, one elevation, 12px padding.', 'Placement bottom-end by default, as in the product.'],
    map: byProp({ trigger: (v) => (v === 'hover' ? 'hover' : 'click'), placement: (v) => (v.startsWith('bottom') ? 'bottom' : v.startsWith('top') ? 'top' : v) }),
  },

  MAlert: {
    issues: ['73 of 74 alerts are banners and 54 are errors.', 'showIcon is switched off 35 times and closable off 37 times, so the same message looks different on different pages.'],
    changes: ['Banner by default. Always an icon. Not closable unless asked.', 'Four types kept: info · success · warning · error. 4px radius, tokens only.'],
    map: byProp({ banner: () => 'banner (default)', showIcon: (v) => (String(v) === 'false' ? 'icon off (only above a list)' : 'icon on'), closable: (v) => (String(v) === 'true' ? 'closable (opt-in)' : 'not closable (default)') }),
  },

  MModal: {
    issues: [
      '27 modals use 16 different widths (400 to 1,200, in numbers and "px" strings).',
      '14 are centred, the rest are not. maskClosable (9) and destroyOnClose (2) are written but are not props.',
    ],
    changes: ['Four widths: sm 480 · md 640 · lg 960 · xl 1200. Every old width maps to the nearest.', 'Always centred. 8px radius, one header/footer layout.'],
    map: byProp({
      width: (v) => {
        const n = parseInt(v, 10)
        if (!n) return 'md · 640'
        return n <= 520 ? 'sm · 480' : n <= 760 ? 'md · 640' : n <= 1000 ? 'lg · 960' : 'xl · 1200'
      },
      centered: () => 'always centred',
      maskClosable: () => 'removed: not a prop',
      destroyOnClose: () => 'removed: not a prop',
    }),
  },

  MDrawer: {
    issues: ['8 drawers use 7 different widths (numbers, px strings and percentages).'],
    changes: ['Three widths: sm 480 · md 720 · lg 960. Always on the right, 8px radius on the open edge.'],
    map: byProp({ width: (v) => { const n = parseInt(v, 10); if (!n || String(v).includes('%')) return 'md · 720'; return n <= 560 ? 'sm · 480' : n <= 800 ? 'md · 720' : 'lg · 960' } }),
  },

  MTab: {
    issues: ['Tab bar side is written two ways: position (42) and tabPosition (1).', 'editable-card and large are never used.'],
    changes: ['One prop for the side: tabPosition. Two sizes: small and default. Line tabs by default, card tabs only for document-like views.'],
    map: byProp({ position: (v) => 'tabPosition=' + v, tabPosition: (v) => 'tabPosition=' + v, size: CONTROL_SIZE }),
  },

  MDivider: {
    issues: ['darkVariant (5) and lightVariant (3, not a prop) both exist. left/right/start orientation are never used.'],
    changes: ['One divider colour (border token). Dashed only for "more below" separators.'],
    map: byProp({ darkVariant: () => 'border token', lightVariant: () => 'border token' }),
  },

  MCol: {
    issues: [
      'Two grids are mixed: MCol size uses 12 columns, while span (76 uses) uses Ant’s 24 columns.',
      'size 21 and 24 overflow the 12-column grid (10 uses). xsm, gutter, align on MCol and size on MRow do nothing.',
    ],
    changes: ['One 12-column grid. span values map to size (span ÷ 2). Values over 12 become 12.', 'Simple rows of controls move to Flex/Stack (see the developer Storybook).'],
    map: byProp({ size: (v) => (Number(v) > 12 ? 'size 12' : null), span: (v) => 'size ' + Math.min(12, Math.round(Number(v) / 2)) }),
  },

  MCollapse: {
    issues: ['Expand icon is at the end on 16 collapses and at the start on 1. bordered is switched off on 29 of 51.'],
    changes: ['Expand icon always at the end. Borderless by default, one header height (40px).'],
    map: byProp({ expandIconPosition: () => 'end (always)', bordered: () => 'borderless (default)' }),
  },
})

export const refinementFor = (name) => refinements[name] || null
