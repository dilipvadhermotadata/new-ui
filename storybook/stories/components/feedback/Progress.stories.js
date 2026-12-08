import * as V from 'vue'
import { allVariants, usage as vsUsage } from '../../_shared/VariantSheet'
import { box, autoOpen, withTrigger } from '../../_shared/variant-helpers'
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { expect, within, waitFor } from 'storybook/test'
import MProgress from '@ui/components/Progress/Progress.vue'

/**
 * Shows how far along something is: SLA time elapsed, import / upload progress,
 * survey completion. The value is `modelValue` (0–100); any other Ant Progress
 * prop (`status`, `strokeColor`, `showInfo`, `steps`, `gapDegree`…) passes
 * through. Defaults to a **circle** with `size: 10` — always set a size (e.g.
 * `80` for a circle, `[300, 8]` or `'small'` for a line). For indeterminate
 * waiting use a spinner or `MPlaceholder` instead.
 */
const meta = {
  title: 'Components/Progress',
  component: MProgress,
  argTypes: {
    modelValue: { control: { type: 'range', min: 0, max: 100, step: 1 }, description: 'Percent complete.' },
    type: { control: 'inline-radio', options: ['line', 'circle', 'dashboard'] },
    size: { control: 'object', description: 'Circle: px number. Line: `small` / `default` / `[width, height]`.' },
    status: { control: 'inline-radio', options: [undefined, 'normal', 'active', 'success', 'exception'], description: 'Passed through to Ant.' },
    showInfo: { control: 'boolean', description: 'Show the percentage (Ant prop).' },
    strokeColor: { control: 'color', description: 'Ant prop.' },
    format: { control: false, description: '`(percent) => text` — custom label.' },
  },
  args: { modelValue: 62, type: 'line', size: [360, 8], showInfo: true },
  render: (args) => ({
    components: { MProgress },
    setup: () => ({ args }),
    template: `<div style="max-width:480px"><MProgress v-bind="args" /></div>`,
  }),
}
export default meta

export const Playground = {}

export const Line = {
  render: () => ({
    components: { MProgress },
    template: `
      <div class="sb-col" style="max-width:480px">
        <MProgress type="line" :size="[400, 8]" :model-value="30" />
        <MProgress type="line" :size="[400, 8]" :model-value="55" status="active" />
        <MProgress type="line" :size="[400, 8]" :model-value="100" />
        <MProgress type="line" :size="[400, 8]" :model-value="70" status="exception" />
        <MProgress type="line" :size="[400, 8]" :model-value="45" :show-info="false" />
        <MProgress type="line" size="small" :model-value="80" />
      </div>`,
  }),
}

export const Circle = {
  render: () => ({
    components: { MProgress },
    template: `
      <div class="sb-row">
        <MProgress type="circle" :size="80" :model-value="25" />
        <MProgress type="circle" :size="80" :model-value="75" />
        <MProgress type="circle" :size="80" :model-value="100" />
        <MProgress type="circle" :size="80" :model-value="60" status="exception" />
        <MProgress type="circle" :size="48" :model-value="40" />
      </div>`,
  }),
}

export const Dashboard = {
  render: () => ({
    components: { MProgress },
    template: `
      <div class="sb-row">
        <MProgress type="dashboard" :size="100" :model-value="82" :format="(p) => p + '% CSAT'" />
        <MProgress type="dashboard" :size="100" :model-value="48" :gap-degree="90" />
      </div>`,
  }),
}

export const Statuses = {
  render: () => ({
    components: { MProgress },
    template: `
      <div class="sb-col" style="max-width:480px">
        <div class="sb-label">normal</div><MProgress type="line" :size="[400, 8]" :model-value="40" status="normal" />
        <div class="sb-label">active</div><MProgress type="line" :size="[400, 8]" :model-value="40" status="active" />
        <div class="sb-label">success</div><MProgress type="line" :size="[400, 8]" :model-value="100" status="success" />
        <div class="sb-label">exception</div><MProgress type="line" :size="[400, 8]" :model-value="40" status="exception" />
      </div>`,
  }),
}

/**
 * SLA timer pattern: elapsed share of the resolution target, green → amber at
 * 75% → red when breached, with a custom label.
 */
export const SlaTimer = {
  render: () => ({
    components: { MProgress },
    setup() {
      const rows = [
        { id: 'INC-1038', subject: 'Printer on 3rd floor offline', elapsed: 20, target: '8h' },
        { id: 'INC-1042', subject: 'VPN disconnects every 10 minutes', elapsed: 82, target: '8h' },
        { id: 'INC-1047', subject: 'Payroll app returns HTTP 500', elapsed: 100, target: '4h' },
      ]
      const color = (p) => (p >= 100 ? 'var(--secondary-red, #f04e3e)' : p >= 75 ? 'var(--secondary-orange, #f5a623)' : 'var(--secondary-green, #3ac279)')
      const label = (p) => (p >= 100 ? 'Breached' : `${p}% elapsed`)
      return { rows, color, label }
    },
    template: `
      <div class="sb-col" style="max-width:560px">
        <div v-for="r in rows" :key="r.id" class="sb-frame" style="padding:12px">
          <div class="flex justify-between mb-1"><b>{{ r.id }}</b><span class="text-neutral-light">Resolve within {{ r.target }}</span></div>
          <div class="mb-1">{{ r.subject }}</div>
          <MProgress type="line" :size="[480, 6]" :model-value="r.elapsed" :stroke-color="color(r.elapsed)"
            :status="r.elapsed >= 100 ? 'exception' : 'normal'" :format="() => label(r.elapsed)" />
        </div>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(within(canvasElement).getByText('Breached')).toBeVisible())
    await waitFor(() => expect(within(canvasElement).getByText('82% elapsed')).toBeVisible())
  },
}

/** Live update: an import job ticks up to 100% and turns green. */
export const LiveImport = {
  render: () => ({
    components: { MProgress },
    setup() {
      const p = ref(0)
      let t
      onMounted(() => {
        t = setInterval(() => {
          p.value = Math.min(100, p.value + 20)
          if (p.value >= 100) clearInterval(t)
        }, 150)
      })
      onUnmounted(() => clearInterval(t))
      const text = computed(() => (p.value >= 100 ? 'Imported 250 users' : `Importing users… ${p.value}%`))
      return { p, text }
    },
    template: `
      <div style="max-width:480px">
        <div class="mb-1">{{ text }}</div>
        <MProgress type="line" :size="[400, 8]" :model-value="p" :status="p >= 100 ? 'success' : 'active'" />
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    await waitFor(() => expect(within(canvasElement).getByText('Imported 250 users')).toBeVisible(), { timeout: 3000 })
  },
}

/** Types, statuses and sizes, with product usage. */
export const AllVariants = allVariants({
  component: MProgress,
  name: 'MProgress',
  base: { modelValue: 60 },
  wrap: box(220),
  intro: 'Used once in the product, with every prop bound dynamically.',
  sections: [
    { prop: 'type', default: 'circle', values: ['circle', 'line', 'dashboard'], props: { size: 80 } },
    { prop: 'status', hint: 'passed through to ant Progress', values: ['normal', 'active', 'success', 'exception'], props: { type: 'line' } },
    { title: 'size (circle)', items: [60, 80, 120].map((s) => ({ label: `size=${s}`, props: { size: s }, count: 0 })) },
  ],
})
