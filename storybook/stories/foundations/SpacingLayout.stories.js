import { computed } from 'vue'
import { expect, within, waitFor } from 'storybook/test'
import FlotoPageHeader from '@components/_base-page-header.vue'
import { readVar, useThemeTick } from './token-utils'
import './foundations.css'

/**
 * Spacing scale, the MRow/MCol grid and the standard page frame.
 */
export default {
  title: 'Foundation/Spacing & Layout',
  tags: ['!autodocs'],
  parameters: { layout: 'padded', controls: { disable: true }, actions: { disable: true } },
}

// Steps most used across the product's templates (counted from src/**/*.vue).
const STEPS = [
  [0.5, '2px', 'Hairline gaps, icon nudges'],
  [1, '4px', 'Icon ↔ label, tight inline gaps (2nd most used)'],
  [1.5, '6px', 'Chip padding, dense lists'],
  [2, '8px', 'Default gap between related controls (most used)'],
  [2.5, '10px', 'Card header padding'],
  [3, '12px', 'Page header padding (p-3), panel padding'],
  [4, '16px', 'Card / section padding, form column gutter'],
  [6, '24px', 'Between page sections'],
  [8, '32px', 'Empty-state and hero spacing'],
]

export const SpacingScale = {
  tags: ['!dev'],
  render: () => ({
    setup() {
      const { tick } = useThemeTick()
      const base = computed(() => {
        tick.value
        return readVar('--spacing', document.documentElement) || '0.25rem'
      })
      return { steps: STEPS, base }
    },
    template: `
      <div>
        <p class="fd-sub">Tailwind v4 spacing: every step is <code>calc(var(--spacing) × n)</code> with <code>--spacing: {{ base }}</code> (4px).</p>
        <table class="fd-table">
          <thead><tr><th>Step</th><th>Classes</th><th>Size</th><th style="width:40%">Visual</th><th>Typical use</th></tr></thead>
          <tbody>
            <tr v-for="s in steps" :key="s[0]">
              <td class="fd-value">{{ s[0] }}</td>
              <td><code class="fd-value">p-{{ s[0] }} · m-{{ s[0] }} · gap-{{ s[0] }}</code></td>
              <td class="fd-value">{{ s[1] }}</td>
              <td><div :style="{ width: 'calc(var(--spacing, 0.25rem) * ' + s[0] * 4 + ')', height: '14px', background: 'var(--chart-vivid-teal)', borderRadius: '2px', opacity: .85 }" /></td>
              <td class="fd-note">{{ s[2] }}</td>
            </tr>
          </tbody>
        </table>
        <p class="fd-caption" style="margin-top:8px">Visual bars are drawn at 4× scale so small steps are visible.</p>
      </div>`,
  }),
}

const cell = (label) =>
  `<div style="background:color-mix(in srgb, var(--page-link-color) 14%, transparent);border:1px solid color-mix(in srgb, var(--page-link-color) 35%, transparent);border-radius:4px;padding:8px;font-size:11px;text-align:center;color:var(--page-text-color)">${label}</div>`

/** MRow / MCol: a 12-column grid (MCol doubles `size` onto Ant's 24-column grid). */
export const Grid = {
  tags: ['!dev'],
  render: () => ({
    template: `
      <div class="sb-col" style="gap:10px">
        <div class="sb-label">size 12</div>
        <MRow><MCol :size="12">${cell(':size="12"')}</MCol></MRow>
        <div class="sb-label">6 + 6 — two-column form</div>
        <MRow><MCol :size="6">${cell('6')}</MCol><MCol :size="6">${cell('6')}</MCol></MRow>
        <div class="sb-label">4 + 4 + 4</div>
        <MRow><MCol :size="4">${cell('4')}</MCol><MCol :size="4">${cell('4')}</MCol><MCol :size="4">${cell('4')}</MCol></MRow>
        <div class="sb-label">3 × 4 — filter bars, property rows</div>
        <MRow><MCol :size="3">${cell('3')}</MCol><MCol :size="3">${cell('3')}</MCol><MCol :size="3">${cell('3')}</MCol><MCol :size="3">${cell('3')}</MCol></MRow>
        <div class="sb-label">8 + 4 — content + side panel</div>
        <MRow><MCol :size="8">${cell('8')}</MCol><MCol :size="4">${cell('4')}</MCol></MRow>
        <div class="sb-label">auto-size + fill — toolbar pattern</div>
        <MRow :gutter="8"><MCol auto-size>${cell('auto-size')}</MCol><MCol>${cell('no size → fills')}</MCol><MCol auto-size>${cell('auto-size')}</MCol></MRow>
        <div class="sb-label">responsive: :lg="4" :md="6" :sm="12"</div>
        <MRow><MCol :lg="4" :md="6" :sm="12">${cell('lg 4 · md 6 · sm 12')}</MCol><MCol :lg="4" :md="6" :sm="12">${cell('lg 4 · md 6 · sm 12')}</MCol><MCol :lg="4" :md="12" :sm="12">${cell('lg 4 · md 12')}</MCol></MRow>
        <div class="sb-label">:gutter="0" — flush rows (headers, toolbars)</div>
        <MRow :gutter="0"><MCol :size="6">${cell('6')}</MCol><MCol :size="6">${cell('6')}</MCol></MRow>
      </div>`,
  }),
}

/** The standard list/detail page frame: header, toolbar, content. */
export const PageLayout = {
  tags: ['!dev'],
  render: () => ({
    components: { FlotoPageHeader },
    template: `
      <div style="border:1px solid var(--border-color);border-radius:8px;overflow:hidden;background:var(--common-main-bg)">
        <div class="fd-annot" style="background:var(--page-background-color)">
          <span class="fd-annot__tag">FlotoPageHeader · p-3</span>
          <FlotoPageHeader title="Incidents" use-divider>
            <template #after-title>
              <div class="flex items-center gap-2">
                <MButton variant="default"><MIcon name="download" class="mr-1" />Export</MButton>
                <MButton><MIcon name="plus" class="mr-1" />Create Incident</MButton>
              </div>
            </template>
          </FlotoPageHeader>
        </div>
        <div class="fd-annot px-3 pb-2" style="background:var(--page-background-color)">
          <span class="fd-annot__tag">Toolbar · px-3 · gap-2</span>
          <MRow :gutter="8" class="items-center">
            <MCol :size="4"><MInput placeholder="Search by subject, ID or requester" /></MCol>
            <MCol auto-size><MButton variant="neutral-lightest"><MIcon name="filter" class="mr-1" />Filters</MButton></MCol>
          </MRow>
        </div>
        <div class="fd-annot p-3" style="min-height:180px">
          <span class="fd-annot__tag">Content · --common-main-bg · p-3</span>
          <MRow :gutter="12">
            <MCol :size="8"><div class="fd-card" style="height:150px"><div class="fd-caption">Main content — list / form (8 cols)</div></div></MCol>
            <MCol :size="4"><div class="fd-card" style="height:150px"><div class="fd-caption">Side panel (4 cols)</div></div></MCol>
          </MRow>
        </div>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(within(canvasElement).getByText('Incidents')).toBeVisible())
  },
}
