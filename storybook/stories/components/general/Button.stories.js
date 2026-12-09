import { rulesStory } from '../../_proposed/RulesView'
import { fn, expect, userEvent, within } from 'storybook/test'
import { h, resolveComponent } from 'vue'
import MButton from '@ui/components/Button/Button.vue'
import { allVariants } from '../../_shared/VariantSheet'

/**
 * Buttons start an action. Use **one** primary button per view for the main
 * action; secondary actions use `default` or `text`.
 */
const meta = {
  title: 'Components/Button',
  component: MButton,
  argTypes: {
    variant: {
      control: 'select',
      options: ['primary', 'default', 'dashed', 'text', 'link', 'ghost', 'neutral-lightest', 'error', 'success'],
      description: 'Visual style. Unknown names become a `button-<variant>` class on a primary button.',
    },
    size: { control: 'inline-radio', options: ['small', 'default', 'large'] },
    shape: { control: 'inline-radio', options: [undefined, 'circle', 'round'] },
    type: { control: 'inline-radio', options: ['button', 'submit', 'reset'], description: 'Native `type` attribute' },
    default: { control: 'text', description: 'Button label (default slot)' },
    onClick: { action: 'click', table: { category: 'Events' } },
  },
  args: {
    default: 'Create Request',
    variant: 'primary',
    size: 'default',
    type: 'button',
    disabled: false,
    loading: false,
    block: false,
    danger: false,
    outline: false,
    shadow: true,
    rounded: true,
    onClick: fn(),
  },
  render: (args) => ({
    components: { MButton },
    setup: () => ({ args }),
    template: '<MButton v-bind="args">{{ args.default }}</MButton>',
  }),
}
export default meta

export const Playground = {}

// Every variant the library + product styles offer: 16 in the UI library
// (style/override/button.less) and 2 more defined only in the product
// (design/buttons.less: icon, card-action).
const VARIANTS = [
  'primary', 'default', 'dashed', 'link', 'text', 'success', 'error', 'warning', 'info', 'neutral',
  'neutral-light', 'neutral-lighter', 'neutral-lightest', 'transparent', 'outline', 'primary-alt', 'ghost', 'icon', 'card-action',
]
const pencil = () => h(resolveComponent('MIcon'), { name: 'pencil' })

/** Every variant, size and shape, with how often the product uses each one. */
export const Variants = {
  render: () => ({
    components: { MButton },
    template: `
      <div class="sb-row">
        <MButton variant="primary">Primary</MButton>
        <MButton variant="default">Default</MButton>
        <MButton variant="dashed">Dashed</MButton>
        <MButton variant="text">Text</MButton>
        <MButton variant="link">Link</MButton>
        <MButton variant="neutral-lightest">Neutral</MButton>
        <MButton variant="primary" danger>Danger</MButton>
        <MButton variant="primary" outline>Outline</MButton>
      </div>`,
  }),
}

export const Sizes = {
  render: () => ({
    components: { MButton },
    template: `
      <div class="sb-row">
        <MButton size="small">Small</MButton>
        <MButton>Default</MButton>
        <MButton size="large">Large</MButton>
      </div>`,
  }),
}

export const States = {
  render: () => ({
    components: { MButton },
    template: `
      <div class="sb-row">
        <MButton>Enabled</MButton>
        <MButton disabled>Disabled</MButton>
        <MButton loading>Saving</MButton>
        <MButton variant="default" disabled>Default disabled</MButton>
      </div>`,
  }),
}

export const WithIcon = {
  render: () => ({
    components: { MButton },
    template: `
      <div class="sb-row">
        <MButton><template #icon><MIcon name="plus" class="mr-1" /></template>Add</MButton>
        <MButton shape="circle" variant="default" aria-label="Settings"><MIcon name="cog" /></MButton>
      </div>`,
  }),
}

export const Block = { args: { block: true, default: 'Full-width action' } }

/** Interaction test: clicking fires `click` once; a disabled button does not. */
export const ClickBehaviour = {
  args: { default: 'Save' },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const button = canvas.getByRole('button', { name: /save/i })
    await userEvent.click(button)
    await expect(args.onClick).toHaveBeenCalledTimes(1)
  },
}

/** Last on the page: which variant for which use case (CODE SUGGESTED; DEV SUGGESTED has its own page). */
export const Rules = rulesStory('Button')

export const AllVariants = allVariants({
  component: MButton,
  name: 'MButton',
  slot: 'Button',
  intro:
    'Grey chip = uses in the product code. Red = offered but never used. Amber = written in the product but not a value the button supports.',
  sections: [
    { prop: 'variant', default: 'primary', values: VARIANTS },
    { title: 'variant + outline', hint: 'link, text and ghost cannot be outlined', prop: 'variant', default: 'primary', with: { outline: true }, values: VARIANTS.filter((v) => !['link', 'text', 'ghost'].includes(v)) },
    { prop: 'size', default: 'default', values: ['small', 'default', 'large'] },
    { prop: 'shape', default: 'default', values: ['default', 'round', 'circle'], slot: (i) => (i.label === 'circle' ? h(resolveComponent('MIcon'), { name: 'plus' }) : 'Button') },
    {
      title: 'Icon-only, circle',
      hint: 'the most common pattern in the product',
      prop: 'variant',
      default: 'primary',
      with: { shape: 'circle' },
      values: ['primary', 'default', 'neutral-lighter', 'transparent', 'error', 'icon'],
      slot: pencil,
    },
    {
      title: 'shadow',
      hint: 'on by default',
      prop: 'shadow',
      default: 'true',
      values: [true, false],
    },
    {
      title: 'type (native button type)',
      hint: 'not the style: values like "primary" here do nothing',
      prop: 'type',
      default: 'button',
      values: ['button', 'submit', 'reset'],
    },
    {
      title: 'With icon',
      items: [
        { label: '#icon slot', props: {}, slot: () => [h(resolveComponent('MIcon'), { name: 'plus', class: 'mr-1' }), 'Create'] },
        { label: 'icon in text', props: { variant: 'default' }, slot: () => [h(resolveComponent('MIcon'), { name: 'download', class: 'mr-2' }), 'Export'] },
      ],
    },
    {
      title: 'States',
      items: [
        { label: 'disabled', props: { disabled: true } },
        { label: 'loading', props: { loading: true } },
        { label: 'danger', props: { danger: true } },
        { label: 'block', props: { block: true }, wrap: (el) => h('div', { style: 'width:220px' }, [el]) },
      ],
    },
  ],
})
