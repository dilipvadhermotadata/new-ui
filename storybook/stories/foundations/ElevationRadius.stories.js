import { ref, onMounted, nextTick, watch } from 'vue'
import { useThemeTick } from './token-utils'
import './foundations.css'

/**
 * Shadows, corner radii and borders — measured from the rendered elements so
 * the numbers always match the stylesheet (and the current theme).
 */
export default {
  title: 'Foundation/Elevation & Radius',
  tags: ['!autodocs'],
  parameters: { layout: 'padded', controls: { disable: true }, actions: { disable: true } },
}

/** Measure one computed property of each `[data-measure]` child after mount and on theme change. */
function useComputed(prop) {
  const root = ref(null)
  const values = ref({})
  const { tick } = useThemeTick()
  const run = async () => {
    await nextTick()
    const out = {}
    root.value?.querySelectorAll('[data-measure]').forEach((el) => {
      out[el.dataset.measure] = getComputedStyle(el)[prop]
    })
    values.value = out
  }
  onMounted(run)
  watch(tick, run)
  return { root, values }
}

const SHADOWS = [
  ['none', 'Flat (default)', 'Cards, widgets, tables — ServiceOps separates surfaces with borders, not shadows.', 'border:1px solid var(--border-color)'],
  ['feature', 'var(--shadow-feature-card)', 'Feature / entity cards at rest.', 'box-shadow:var(--shadow-feature-card)'],
  ['feature-hover', 'var(--shadow-feature-card-hover)', 'Same card on hover (lift).', 'box-shadow:var(--shadow-feature-card-hover)'],
  ['tooltip', 'var(--tooltip-box-shadow)', 'Tooltips.', 'box-shadow:var(--tooltip-box-shadow)'],
  ['popover', '.shadow-popover', 'Dropdowns, popovers, pickers.', ''],
  ['overlay', '.shadow-overlay-panel', 'Floating panels, drawers over content.', ''],
  ['drop', '.shadow-drop-target', 'Drag-and-drop target highlight (focus ring style).', ''],
]

export const Shadows = {
  tags: ['!dev'],
  render: () => ({
    setup() {
      const { root, values } = useComputed('boxShadow')
      return { root, values, shadows: SHADOWS }
    },
    template: `
      <div ref="root" class="fd-grid" style="grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:24px;padding:8px;background:var(--common-main-bg);border-radius:8px">
        <div v-for="s in shadows" :key="s[0]">
          <div :data-measure="s[0]" :class="s[1].startsWith('.') ? s[1].slice(1) : ''"
               :style="'height:96px;border-radius:8px;background:var(--page-background-color);display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:500;' + s[3]">
            {{ s[1] }}
          </div>
          <div class="fd-note" style="margin-top:8px">{{ s[2] }}</div>
          <div class="fd-value" :title="values[s[0]]" style="margin-top:2px">{{ values[s[0]] }}</div>
        </div>
      </div>`,
  }),
}

const RADII = [
  ['rounded-xs', 'Tiny chips, inline code'],
  ['rounded-sm', 'Skeleton bones, small tags'],
  ['rounded', 'Default: inputs, tags, table cells (most used; overridden to 4px in general.less)'],
  ['rounded-md', 'Dropdown items, list rows'],
  ['rounded-lg', 'Cards, panels, buttons (@btn-radius 8px)'],
  ['rounded-xl', 'Interactive cards (.m-interactive-card 12px), modals'],
  ['rounded-full', 'Avatars, dots, pill badges, toggles'],
]

export const Radius = {
  tags: ['!dev'],
  render: () => ({
    setup() {
      const { root, values } = useComputed('borderTopLeftRadius')
      return { root, values, radii: RADII }
    },
    template: `
      <div ref="root" class="fd-grid" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:20px">
        <div v-for="r in radii" :key="r[0]" style="display:flex;flex-direction:column;gap:6px">
          <div :data-measure="r[0]" :class="r[0]" style="height:72px;background:color-mix(in srgb, var(--page-link-color) 12%, transparent);border:1.5px solid var(--page-link-color)" />
          <code class="fd-token">.{{ r[0] }}</code>
          <span class="fd-value">{{ values[r[0]] }}</span>
          <span class="fd-note">{{ r[1] }}</span>
        </div>
      </div>`,
  }),
}

/** Borders as the components actually draw them. */
export const Borders = {
  tags: ['!dev'],
  render: () => ({
    setup() {
      const { root, values } = useComputed('borderTopColor')
      return { root, values }
    },
    template: `
      <div ref="root" class="fd-grid" style="grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:20px">
        <div>
          <div data-measure="bordered" class="bordered rounded-lg p-4" style="font-size:12px">.bordered — 1px solid var(--border-color)</div>
          <div class="fd-value" style="margin-top:6px">{{ values.bordered }}</div>
        </div>
        <div>
          <div data-measure="hover" class="rounded-lg p-4" style="font-size:12px;border:1px solid var(--border-color-hover)">Hover — var(--border-color-hover)</div>
          <div class="fd-value" style="margin-top:6px">{{ values.hover }}</div>
        </div>
        <div>
          <div data-measure="divider" style="font-size:12px;padding:8px 0;border-bottom:1px solid var(--border-color)">Divider / section rule</div>
          <div class="fd-value" style="margin-top:6px">{{ values.divider }}</div>
        </div>
        <div>
          <MInput placeholder="Field border (MInput)" />
          <div class="fd-note" style="margin-top:6px">Inputs draw their own border; focus uses the primary colour.</div>
        </div>
        <div>
          <div class="rounded-lg p-4" style="font-size:12px;border:1px dashed var(--border-color-hover)">Dashed — drop zones, "add" placeholders</div>
        </div>
        <div>
          <div data-measure="error" class="rounded-lg p-4" style="font-size:12px;border:1px solid var(--secondary-red)">Error — var(--secondary-red)</div>
          <div class="fd-value" style="margin-top:6px">{{ values.error }}</div>
        </div>
      </div>`,
  }),
}
