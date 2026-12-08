import { expect } from 'storybook/test'
import FlotoChartWireframe from '@components/chart/_base-chart-wireframe.vue'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * `FlotoChartWireframe` is a static, decorative chart illustration (tints of
 * one colour, `aria-hidden`) used as a widget preview — e.g. the dashboard
 * layout drawer's tile thumbnails. It stretches to fill its box. For a real
 * chart with data use `FlotoChart` / Highcharts.
 */
const meta = {
  title: 'App Components/Display/Chart Wireframe',
  component: FlotoChartWireframe,
  argTypes: {
    kind: {
      control: 'inline-radio',
      options: ['line', 'donut', 'hbar', 'stack'],
      description: 'Chart shape — required.',
    },
  },
  args: { kind: 'line' },
  render: (args) => ({
    setup: () => ({ args }),
    template: `<div class="flex" style="width:320px;height:180px;border:1px solid var(--border-color);border-radius:8px">
      <FlotoChartWireframe v-bind="args" />
    </div>`,
  }),
}
export default meta

export const Playground = {
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.lpc svg .lpc-series')).toBeTruthy()
  },
}
export const Line = { args: { kind: 'line' } }
export const Donut = {
  args: { kind: 'donut' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelector('.lpc-donut')).toBeTruthy()
  },
}
export const HorizontalBar = {
  args: { kind: 'hbar' },
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('rect.lpc-s2').length).toBeGreaterThan(0)
  },
}
export const Stacked = { args: { kind: 'stack' } }

/** Same tiles as the dashboard layout drawer. */
export const DashboardTiles = {
  render: () => ({
    setup: () => ({
      tiles: [
        { kind: 'line', title: 'Open Requests' },
        { kind: 'donut', title: 'By Priority' },
        { kind: 'hbar', title: 'By Status' },
        { kind: 'stack', title: 'Status by Priority' },
      ],
    }),
    template: `<div style="display:grid;grid-template-columns:repeat(2,260px);gap:12px">
      <div v-for="t in tiles" :key="t.kind" class="flex flex-col" style="height:170px;border:1px solid var(--border-color);border-radius:8px">
        <div class="px-3 pt-2 font-medium">{{ t.title }}</div>
        <FlotoChartWireframe :kind="t.kind" />
      </div>
    </div>`,
  }),
  play: async ({ canvasElement }) => {
    await expect(canvasElement.querySelectorAll('.lpc').length).toBe(4)
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoChartWireframe')
