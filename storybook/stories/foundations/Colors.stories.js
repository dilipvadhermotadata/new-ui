import { computed, ref } from 'vue'
import { expect, userEvent, within, waitFor } from 'storybook/test'
import { successToast } from '@ui/services'
import { describeToken, luminance, contrastRatio, readVar, useThemeTick, collectDeclaredTokens, copyText } from './token-utils'
import './foundations.css'

/**
 * Colour tokens, rendered LIVE from the CSS custom properties in
 * `src/design/variable.less` (light `:root`, dark `[data-theme='dark-theme']`).
 * Switch the Theme toolbar to see the dark values. Click a token name to copy
 * `var(--token)`.
 */
export default {
  title: 'Foundation/Colors',
  tags: ['!autodocs'],
  parameters: { layout: 'padded', controls: { disable: true }, actions: { disable: true } },
}

// ---------------------------------------------------------------------------
// Token groups (names only — values always come from the stylesheet)
// ---------------------------------------------------------------------------
const GROUPS = {
  brand: [
    ['--primary', 'Brand colour. Primary buttons, selected states, focus. Near-black on the default theme.'],
    ['--primary-alt', 'Secondary brand shade: header titles, nav active background.'],
    ['--primary-button-bg', 'Primary button fill (follows a custom brand colour).'],
    ['--primary-button-text', 'Text on the primary button.'],
    ['--primary-faded-bg', '12% primary — selected rows, active dropdown items.'],
    ['--primary-faded', '6% primary — subtle highlight surfaces.'],
    ['--page-link-color', 'Hyperlinks and “info” text. Blue because --primary reads as body text.'],
    ['--ai-color-primary', 'AI features accent (kept separate from the brand).'],
  ],
  neutrals: [
    ['--neutral-darkest', 'Pure black. Toast / modal text.'],
    ['--neutral-darker', 'Tooltip background, strong text.'],
    ['--neutral-dark', 'Default text in forms and lists.'],
    ['--neutral-regular', 'Secondary text, icons, captions.'],
    ['--neutral-light', 'Muted text, placeholders, disabled.'],
    ['--neutral-lighter', 'Borders, dividers, tags, neutral buttons.'],
    ['--neutral-lightest', 'Hover rows, input suffixes, grid headers.'],
    ['--secondary-text-color', 'Helper text (.text-helper / .text-soft).'],
  ],
  status: [
    ['--secondary-green', 'Success, resolved, positive trend. (= --severity-clear)'],
    ['--secondary-yellow', 'Warning. (= --severity-warning)'],
    ['--secondary-orange', 'Attention / major. (= --severity-major)'],
    ['--secondary-red', 'Error, destructive actions. (= --severity-critical)'],
    ['--secondary-red-dark', 'Hover state of destructive buttons.'],
    ['--secondary-red-light', 'Soft error accents.'],
  ],
  severity: [
    'down',
    'critical',
    'major',
    'warning',
    'clear',
    'up',
    'maintenance',
    'stop',
    'unreachable',
    'disable',
    'unknown',
    'suspended',
    'none',
  ],
  chart: [
    '--chart-vivid-teal',
    '--chart-tangerine',
    '--chart-neon-purple',
    '--chart-lime-green',
    '--chart-hot-pink',
    '--chart-aqua',
    '--chart-golden-yellow',
    '--chart-electric-coral',
    '--chart-emerald-green',
    '--chart-fuchsia',
    '--chart-amber',
    '--chart-indigo',
    '--chart-sunset-orange',
    '--chart-mint-green',
    '--chart-rose-red',
    '--chart-chartreuse',
    '--chart-bright-violet',
    '--chart-vibrant-magenta',
  ].map((n) => [n, '']),
  surfaces: [
    ['--page-background-color', 'Page, cards, inputs, modals.'],
    ['--common-main-bg', 'App canvas behind widgets / list pages.'],
    ['--common-widget-bg', 'Widget / card body.'],
    ['--widget-header-bg', 'Card header band.'],
    ['--nav-panel-bg', 'Left navigation panel.'],
    ['--grid-header-bg', 'Table header row.'],
    ['--dropdown-background', 'Dropdown / popover menus.'],
    ['--tooltip-background-color', 'Tooltips (dark in both themes).'],
    ['--detail-surface', 'Detail page side panels.'],
    ['--dashboard-background', 'Dashboard canvas.'],
  ],
  text: [
    ['--page-text-color', 'Body text — the default for everything.'],
    ['--text-color-common-primery', 'Primary text in dense lists.'],
    ['--text-color-common-secondary', 'Secondary text in dense lists.'],
    ['--secondary-text-color', 'Helper / meta text.'],
    ['--detail-text', 'Detail page values.'],
    ['--detail-text-secondary', 'Detail page labels.'],
    ['--detail-text-faint', 'Timestamps.'],
    ['--input-placeholder-color', 'Input placeholders.'],
    ['--tabs-text-color', 'Inactive tab labels.'],
  ],
  borders: [
    ['--border-color', 'Default 1px border (.bordered, cards, dividers).'],
    ['--border-color-hover', 'Hover step for interactive surfaces.'],
    ['--field-border-color', 'Form field border.'],
    ['--widget-border-color', 'Dashboard widget border.'],
    ['--border-color-light', '12% primary — subtle outlines (skeletons, chips).'],
    ['--grid-row-border-color', 'Table row separators.'],
    ['--detail-border', 'Detail page panels.'],
  ],
  tags: ['danger', 'success', 'warning', 'info', 'neutral'],
}

// ---------------------------------------------------------------------------
// Swatch grid
// ---------------------------------------------------------------------------
const copyToken = async (name) => {
  await copyText(`var(${name})`)
  successToast(`Copied var(${name})`)
}

const SwatchGrid = {
  name: 'SwatchGrid',
  props: { tokens: { type: Array, required: true }, small: Boolean },
  setup(props) {
    const { tick } = useThemeTick()
    const items = computed(() => {
      tick.value // re-read on theme change
      return props.tokens.map(([name, note]) => {
        const t = describeToken(name)
        const onDark = t.resolved && luminance(t.resolved) < 0.4
        return { ...t, note, fg: onDark ? '#fff' : '#07101f' }
      })
    })
    return { items, copyToken }
  },
  template: `
    <div class="fd-grid" :style="small ? 'grid-template-columns:repeat(auto-fill,minmax(150px,1fr))' : ''">
      <div v-for="t in items" :key="t.name" class="fd-swatch" :data-token="t.name">
        <div class="fd-swatch__chip">
          <div class="fd-swatch__fill" :style="{ background: t.raw, color: t.fg }">
            <span v-if="t.missing">not defined</span>
          </div>
        </div>
        <div class="fd-swatch__meta">
          <button class="fd-token" :title="'Copy var(' + t.name + ')'" @click="copyToken(t.name)">{{ t.name }}</button>
          <span class="fd-value" :title="t.raw">{{ t.hex || t.raw }}</span>
          <span v-if="t.raw && t.hex && !/^#/.test(t.raw)" class="fd-value" :title="t.raw">{{ t.raw }}</span>
          <span v-if="t.note" class="fd-note">{{ t.note }}</span>
        </div>
      </div>
    </div>`,
}

const grid = (key, extra = {}) => ({
  render: () => ({
    components: { SwatchGrid },
    setup: () => ({ tokens: GROUPS[key] }),
    template: '<SwatchGrid :tokens="tokens" />',
  }),
  tags: ['!dev'],
  ...extra,
})

export const Brand = grid('brand')
export const Neutrals = grid('neutrals')
export const StatusColors = grid('status', { name: 'Status (secondary)' })
export const ChartPalette = grid('chart', {
  render: () => ({
    components: { SwatchGrid },
    setup: () => ({ tokens: GROUPS.chart }),
    template: `
      <div>
        <div style="display:flex;height:28px;border-radius:6px;overflow:hidden;margin-bottom:14px">
          <div v-for="t in tokens" :key="t[0]" :style="{ flex: 1, background: 'var(' + t[0] + ')' }" :title="t[0]" />
        </div>
        <SwatchGrid :tokens="tokens" small />
      </div>`,
  }),
})
export const Surfaces = grid('surfaces')
export const TextColors = grid('text', { name: 'Text' })
export const Borders = grid('borders')

/** Severity ramp: base colour + its tint. Monitoring states, SLA, health. */
export const Severity = {
  tags: ['!dev'],
  render: () => ({
    setup() {
      const { tick } = useThemeTick()
      const rows = computed(() => {
        tick.value
        return GROUPS.severity.map((s) => ({
          key: s,
          base: describeToken(`--severity-${s}`),
          lighter: describeToken(`--severity-${s}-lighter`),
        }))
      })
      return { rows, copyToken }
    },
    template: `
      <table class="fd-table">
        <thead><tr><th>State</th><th>Base</th><th>Lighter (tint)</th><th>Sample</th></tr></thead>
        <tbody>
          <tr v-for="r in rows" :key="r.key" :data-token="r.base.name">
            <td style="text-transform:capitalize;font-weight:500">{{ r.key }}</td>
            <td>
              <span class="fd-mini-chip" :style="{ background: r.base.raw }" />
              <button class="fd-token" style="margin-inline-start:8px" @click="copyToken(r.base.name)">{{ r.base.name }}</button>
              <span class="fd-value" style="margin-inline-start:8px">{{ r.base.hex }}</span>
            </td>
            <td>
              <span class="fd-mini-chip" :style="{ background: r.lighter.raw }" />
              <button class="fd-token" style="margin-inline-start:8px" @click="copyToken(r.lighter.name)">{{ r.lighter.name }}</button>
              <span class="fd-value" style="margin-inline-start:8px">{{ r.lighter.hex }}</span>
            </td>
            <td>
              <span class="fd-pill" :style="{ background: r.lighter.raw, color: r.base.raw }">
                <span :style="{ width: '6px', height: '6px', borderRadius: '50%', background: r.base.raw, display: 'inline-block' }" />
                {{ r.key }}
              </span>
            </td>
          </tr>
        </tbody>
      </table>`,
  }),
}

/** Detail-page status tag pairs (background + text) with their measured contrast. */
export const StatusTags = {
  tags: ['!dev'],
  render: () => ({
    setup() {
      const { tick } = useThemeTick()
      const rows = computed(() => {
        tick.value
        return GROUPS.tags.map((k) => {
          const bg = describeToken(`--detail-tag-${k}-bg`)
          const fg = describeToken(`--detail-tag-${k}-text`)
          return { k, bg, fg, ratio: contrastRatio(bg.resolved, fg.resolved).toFixed(1) }
        })
      })
      return { rows }
    },
    template: `
      <table class="fd-table">
        <thead><tr><th>Tag</th><th>Background</th><th>Text</th><th>Contrast</th></tr></thead>
        <tbody>
          <tr v-for="r in rows" :key="r.k">
            <td><span :style="{ background: r.bg.raw, color: r.fg.raw, padding: '2px 10px', borderRadius: '4px', fontSize: '12px', fontWeight: 500, textTransform: 'capitalize' }">{{ r.k }}</span></td>
            <td><code class="fd-value">{{ r.bg.name }}</code> <span class="fd-value">{{ r.bg.hex }}</span></td>
            <td><code class="fd-value">{{ r.fg.name }}</code> <span class="fd-value">{{ r.fg.hex }}</span></td>
            <td><span class="fd-pill" :style="r.ratio >= 4.5 ? 'color:var(--secondary-green)' : 'color:var(--secondary-orange)'">{{ r.ratio }} : 1 {{ r.ratio >= 4.5 ? 'AA' : 'AA large' }}</span></td>
          </tr>
        </tbody>
      </table>`,
  }),
}

/**
 * Every colour custom property the app declares, read from the loaded
 * stylesheets. Search by name or value. "Dark" marks tokens restated in the
 * `[data-theme='dark-theme']` block — tokens without it keep their light value.
 */
export const AllTokens = {
  name: 'All colour tokens',
  render: () => ({
    setup() {
      const { tick, theme } = useThemeTick()
      const query = ref('')
      const declared = collectDeclaredTokens()
      const all = computed(() => {
        tick.value
        return declared
          .map((d) => ({ ...describeToken(d.name), dark: d.scopes.has('dark') }))
          .filter((t) => t.isColor || t.isGradient)
      })
      const rows = computed(() => {
        const q = query.value.trim().toLowerCase()
        return q ? all.value.filter((t) => t.name.includes(q) || t.hex.toLowerCase().includes(q) || t.raw.toLowerCase().includes(q)) : all.value
      })
      return { rows, all, query, theme, copyToken }
    },
    template: `
      <div>
        <div class="fd-toolbar">
          <MInput v-model="query" placeholder="Search tokens — e.g. severity, #ec5b5b, button" style="max-width:340px" allow-clear data-testid="token-search" />
          <span class="fd-pill" data-testid="token-count">{{ rows.length }} / {{ all.length }} tokens</span>
          <span class="fd-pill">Theme: {{ theme === 'dark-theme' ? 'Dark' : 'Light' }}</span>
        </div>
        <div style="max-height:560px;overflow:auto;border:1px solid var(--border-color);border-radius:8px">
          <table class="fd-table">
            <thead style="position:sticky;top:0;z-index:1"><tr><th style="width:60px"></th><th>Token</th><th>Resolved</th><th>Computed value</th><th>Dark override</th></tr></thead>
            <tbody>
              <tr v-for="t in rows" :key="t.name">
                <td><span class="fd-mini-chip" :style="{ background: t.raw }" /></td>
                <td><button class="fd-token" @click="copyToken(t.name)">{{ t.name }}</button></td>
                <td><span class="fd-value">{{ t.isGradient ? 'gradient' : t.hex }}</span></td>
                <td style="max-width:320px"><span class="fd-value" style="display:block" :title="t.raw">{{ t.raw }}</span></td>
                <td><span v-if="t.dark" class="fd-pill">dark</span></td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const count = await canvas.findByTestId('token-count')
    await waitFor(() => expect(count.textContent).toMatch(/^\d+ \/ \d+/))
    const total = Number(count.textContent.split('/')[1].trim().split(' ')[0])
    await expect(total).toBeGreaterThan(100)
    const input = canvasElement.querySelector('[data-testid="token-search"] input, input[data-testid="token-search"]') || canvasElement.querySelector('input')
    await userEvent.type(input, 'severity-critical')
    await waitFor(() => expect(Number(count.textContent.split('/')[0])).toBeLessThan(total))
    await expect(canvas.getAllByText('--severity-critical').length).toBeGreaterThan(0)
  },
}

/** Quick reference used on the Colors page intro: current theme's key pairs. */
export const KeyPairs = {
  tags: ['!dev'],
  render: () => ({
    setup() {
      const { tick } = useThemeTick()
      const pairs = computed(() => {
        tick.value
        const bg = readVar('--page-background-color')
        return [
          ['--page-text-color', 'Body text'],
          ['--neutral-regular', 'Secondary text'],
          ['--neutral-light', 'Muted / placeholder'],
          ['--page-link-color', 'Links'],
          ['--secondary-red', 'Error text'],
          ['--secondary-green', 'Success text'],
        ].map(([n, label]) => {
          const t = describeToken(n)
          const ratio = contrastRatio(t.resolved, describeToken('--page-background-color').resolved)
          return { ...t, label, bg, ratio: ratio.toFixed(1) }
        })
      })
      return { pairs }
    },
    template: `
      <div class="fd-grid" style="grid-template-columns:repeat(auto-fill,minmax(210px,1fr))">
        <div v-for="p in pairs" :key="p.name" class="fd-card" style="padding:12px 14px">
          <div :style="{ color: p.raw, fontSize: '15px', fontWeight: 500 }">{{ p.label }}</div>
          <div class="fd-value">{{ p.name }}</div>
          <div class="fd-caption" style="margin-top:4px">{{ p.ratio }} : 1 on page background
            <b :style="{ color: p.ratio >= 4.5 ? 'var(--secondary-green)' : p.ratio >= 3 ? 'var(--secondary-orange)' : 'var(--secondary-red)' }">
              {{ p.ratio >= 4.5 ? 'AA' : p.ratio >= 3 ? 'AA large only' : 'decorative only' }}
            </b>
          </div>
        </div>
      </div>`,
  }),
}
