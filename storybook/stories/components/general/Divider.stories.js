import { rulesStory } from '../../_proposed/RulesView'
import { h } from 'vue'
import { allVariants } from '../../_shared/VariantSheet'
import MDivider from '@ui/components/Divider/Divider.vue'

/**
 * Divider separates groups of content in a form, panel or menu. Use a titled
 * divider to introduce a section; use `type="vertical"` between inline actions.
 * For separating menu entries use `MMenuDivider` instead.
 */
const meta = {
  title: 'Layout/Divider',
  component: MDivider,
  argTypes: {
    type: { control: 'inline-radio', options: ['horizontal', 'vertical'] },
    orientation: {
      control: 'inline-radio',
      options: [undefined, 'center', 'left', 'right', 'start', 'end'],
      description: 'Title position. `start`/`end` stretch the line to the edge (RTL-friendly aliases of left/right).',
    },
    dashed: { control: 'boolean' },
    darkVariant: { control: 'boolean', description: 'Adds the `dark-variant` class (stronger line)' },
    default: { control: 'text', description: 'Divider title (default slot)', table: { category: 'Slots' } },
  },
  args: { type: 'horizontal', dashed: false, darkVariant: false, default: 'Request Details' },
  render: (args) => ({
    components: { MDivider },
    setup: () => ({ args }),
    template: `
      <div style="max-width:640px">
        <p>Subject: VPN disconnects every 10 minutes</p>
        <MDivider v-bind="args">{{ args.default }}</MDivider>
        <p>Requester: Priya Nair · Department: Finance</p>
      </div>`,
  }),
}
export default meta

export const Playground = {}

export const Plain = { args: { default: '' } }

export const TitleOrientation = {
  render: () => ({
    components: { MDivider },
    template: `
      <div style="max-width:640px">
        <MDivider>Center (default)</MDivider>
        <MDivider orientation="left">Left</MDivider>
        <MDivider orientation="right">Right</MDivider>
        <MDivider orientation="start">Start — line stretches to end</MDivider>
        <MDivider orientation="end">Show more details</MDivider>
      </div>`,
  }),
}

export const Dashed = {
  render: () => ({
    components: { MDivider },
    template: `
      <div style="max-width:640px">
        <MDivider dashed />
        <MDivider dashed orientation="left">Approval history</MDivider>
      </div>`,
  }),
}

export const DarkVariant = { args: { darkVariant: true, default: 'Resolution' } }

export const Vertical = {
  render: () => ({
    components: { MDivider },
    template: `
      <div class="sb-row" style="gap:0">
        <a href="javascript:;">Assign</a>
        <MDivider type="vertical" />
        <a href="javascript:;">Merge</a>
        <MDivider type="vertical" />
        <a href="javascript:;">Close</a>
      </div>`,
  }),
}

const dividerBox = (el) => h('div', { style: 'width:260px' }, [el])
const verticalBox = (el) => h('div', { style: 'display:flex;align-items:center;height:24px' }, ['Edit', el, 'Delete'])

// CODE SUGGESTED rules (stories/_proposed/rules-code-d.js), before All variants.
export const Rules = rulesStory('Divider')

/** Every option, with how often the product uses each one (usage.json). */
export const AllVariants = allVariants({
  component: MDivider,
  name: 'MDivider',
  slot: 'Title',
  wrap: dividerBox,
  intro:
    'Grey chip = uses in the product code. Red = offered but never used. Amber = written in the product but not a prop/value MDivider supports.',
  sections: [
    {
      prop: 'type',
      default: 'horizontal',
      values: ['horizontal', 'vertical'],
      slot: (i) => (i.label === 'vertical' ? undefined : 'Title'),
      wrap: (el, i) => (i.label === 'vertical' ? verticalBox(el) : dividerBox(el)),
    },
    { title: 'orientation (title position)', prop: 'orientation', default: 'center', values: ['center', 'left', 'right', 'start', 'end'] },
    { prop: 'dashed', default: 'false', values: [false, true] },
    { prop: 'darkVariant', default: 'false', values: [false, true] },
    {
      title: 'lightVariant',
      hint: 'not a prop of MDivider: falls through as an HTML attribute and does nothing',
      prop: 'lightVariant',
      values: [],
    },
    {
      title: 'Without title',
      items: [{ label: 'plain', props: {}, slot: null }],
      slot: null,
    },
  ],
})
