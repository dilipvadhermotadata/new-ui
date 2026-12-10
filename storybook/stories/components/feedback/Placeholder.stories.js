import { rulesStory } from '../../_proposed/RulesView'
import * as V from 'vue'
import { allVariants, usage as vsUsage } from '../../_shared/VariantSheet'
import { box, autoOpen, withTrigger } from '../../_shared/variant-helpers'
import { expect } from 'storybook/test'
import MPlaceholder from '@ui/components/Placeholder/Placeholder.vue'

/**
 * Skeleton shimmer shown while content loads, so the layout doesn't jump. Built
 * on `vue-content-loader`: `type` picks a preset (`list`, `bullets`) or the
 * default stack of `lines` bars; the default slot takes custom SVG shapes
 * (`<rect>`, `<circle>`). Width/height pass through as SVG attributes. In the
 * product, pass `primary-color="var(--loader-primary-color)"` and
 * `secondary-color="var(--loader-secondary-color)"` so it follows the theme. For
 * known-length work use `MProgress`.
 */
const meta = {
  title: 'Components/Placeholder',
  component: MPlaceholder,
  argTypes: {
    type: { control: 'inline-radio', options: [undefined, 'list', 'bullets'], description: 'Preset; empty = `lines` bars.' },
    lines: { control: { type: 'number', min: 1, max: 30 }, description: 'Bars in the default preset.' },
    primaryColor: { control: 'text' },
    secondaryColor: { control: 'text' },
    width: { control: 'number', description: 'SVG width (attr).' },
    height: { control: 'number', description: 'SVG height (attr).' },
    default: { control: false, description: 'Custom SVG shapes.', table: { category: 'Slots' } },
  },
  args: {
    type: undefined,
    lines: 5,
    width: 400,
    height: 130,
    primaryColor: 'var(--loader-primary-color)',
    secondaryColor: 'var(--loader-secondary-color)',
  },
  render: (args) => ({
    components: { MPlaceholder },
    setup: () => ({ args }),
    template: `<div style="width:420px"><MPlaceholder v-bind="args" /></div>`,
  }),
}
export default meta

export const Playground = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('svg rect').length).toBeGreaterThan(0)
  },
}

export const Lines = { args: { lines: 8, height: 200 } }

export const List = { args: { type: 'list' } }

export const Bullets = { args: { type: 'bullets' } }

/** Custom shapes: a ticket-list row skeleton (avatar, subject, meta). */
export const TicketRowSkeleton = {
  render: () => ({
    components: { MPlaceholder },
    template: `
      <div class="sb-col" style="width:560px">
        <MPlaceholder v-for="n in 3" :key="n" :width="560" :height="56"
          primary-color="var(--loader-primary-color)" secondary-color="var(--loader-secondary-color)">
          <circle cx="20" cy="28" r="16" />
          <rect x="48" y="12" rx="4" ry="4" width="300" height="12" />
          <rect x="48" y="34" rx="4" ry="4" width="180" height="10" />
          <rect x="460" y="20" rx="8" ry="8" width="80" height="16" />
        </MPlaceholder>
      </div>`,
  }),
}

export const StaticColors = { args: { primaryColor: '#eef2f6', secondaryColor: '#dee5ed' } }

/** Loader shapes and line counts, with product usage. */
export const Rules = rulesStory('Placeholder')

export const AllVariants = allVariants({
  component: MPlaceholder,
  name: 'MPlaceholder',
  wrap: box(240),
  sections: [
    { prop: 'type', default: 'default', values: ['default', 'list', 'bullets'], props: { lines: 4 } },
    { title: 'lines', items: [3, 6].map((n) => ({ label: `lines=${n}`, props: { lines: n }, count: 0 })) },
  ],
})
