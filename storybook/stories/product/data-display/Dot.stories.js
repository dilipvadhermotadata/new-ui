import { fn, expect, userEvent, within } from 'storybook/test'
import FlotoDot from '@components/_base-dot.vue'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Small colour swatch: status/priority colour next to a label, legend keys,
 * online indicators. Use `shape="square"` for category colours. For a plain
 * inline separator between meta items use `FlotoDotSeparator`; for a count
 * badge use `MBadge`.
 */
const meta = {
  title: 'App Components/Display/Dot',
  component: FlotoDot,
  argTypes: {
    bg: { control: 'color', description: 'Fill colour (any CSS colour or `var(--token)`)' },
    size: { control: { type: 'number', min: 4, max: 32 }, description: 'Width/height in px' },
    shape: { control: 'inline-radio', options: ['dot', 'square'] },
    onClick: { action: 'click', table: { category: 'Events' } },
  },
  args: { bg: '#cecece', size: 8, shape: 'dot', onClick: fn() },
  render: (args) => ({
    components: { FlotoDot },
    setup: () => ({ args }),
    template: '<FlotoDot v-bind="args" />',
  }),
}
export default meta

export const Playground = {}

export const Shapes = {
  render: () => ({
    components: { FlotoDot },
    template: `
      <div class="sb-row">
        <FlotoDot bg="var(--primary)" :size="12" /> dot
        <FlotoDot bg="var(--primary)" :size="12" shape="square" /> square
      </div>`,
  }),
}

export const Sizes = {
  render: () => ({
    components: { FlotoDot },
    template: `
      <div class="sb-row">
        <FlotoDot v-for="s in [6, 8, 10, 14, 20]" :key="s" :size="s" bg="var(--secondary-green)" />
      </div>`,
  }),
}

/** Typical use: priority / status colour beside its name. */
export const StatusLegend = {
  name: 'Status legend',
  render: () => ({
    components: { FlotoDot },
    setup: () => ({
      statuses: [
        ['Open', '#1E88E5'],
        ['In Progress', '#8E44AD'],
        ['Pending', '#F5A623'],
        ['Resolved', '#3BB273'],
        ['Closed', '#8A94A6'],
      ],
    }),
    template: `
      <div class="sb-col">
        <div v-for="[name, color] in statuses" :key="name" class="flex items-center gap-2">
          <FlotoDot :bg="color" /> <span>{{ name }}</span>
        </div>
      </div>`,
  }),
}

export const ClickEmitsEvent = {
  name: 'Click emits event',
  args: { size: 16, bg: 'var(--secondary-red)' },
  play: async ({ canvasElement, args }) => {
    await userEvent.click(canvasElement.querySelector('.dot'))
    await expect(args.onClick).toHaveBeenCalledTimes(1)
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoDot', { only: ['size', 'shape'] })
