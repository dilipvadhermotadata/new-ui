import { ref, computed, watch } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import MRate from '@ui/components/Rate/Rate.vue'
import { h as hVs, resolveComponent as rcVs } from 'vue'
import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { section, notProps, width, compact } from './_variant-items'

/**
 * Star rating — CSAT feedback on a resolved request, knowledge-article
 * usefulness. Pass the score with `:value` and update it from `@change`
 * (the wrapper does not emit `update:value`). Note `allowHalf` defaults to
 * **true**; pass `:allow-half="false"` for whole stars. Read-only display:
 * `disabled`. For numeric entry use **Input Number**.
 */
const meta = {
  title: 'Components/Rate',
  component: MRate,
  argTypes: {
    value: { control: { type: 'number', min: 0, max: 10, step: 0.5 }, description: 'Current score (falls through to ant `Rate`).' },
    count: { control: 'number', description: 'Number of stars (ant default 5).' },
    allowHalf: { control: 'boolean', table: { defaultValue: { summary: 'true' } } },
    allowClear: { control: 'boolean', description: 'Clicking the current score again clears it.', table: { defaultValue: { summary: 'true' } } },
    disabled: { control: 'boolean', description: 'Read-only display.' },
    defaultValue: { control: 'number' },
    autoFocus: { control: 'boolean' },
    tooltips: { control: 'object', description: 'Per-star tooltip text (pass-through).' },
    onChange: { action: 'change', description: 'New score.', table: { category: 'Events' } },
    default: { control: false, description: 'Custom character (replaces the star).', table: { category: 'Slots' } },
  },
  args: {
    value: 3,
    count: 5,
    allowHalf: true,
    allowClear: true,
    disabled: false,
    onChange: fn(),
  },
  render: (args) => ({
    components: { MRate },
    setup() {
      const value = ref(args.value)
      // Read the args live, so changes in Controls apply (a copy made here would not).
      const rest = computed(() => { const { value: _v, onChange, ...r } = args; return r })
      watch(() => args.value, (v) => (value.value = v))
      const handle = (v) => {
        value.value = v
        args.onChange?.(v)
      }
      return { rest, value, handle }
    },
    template: `
      <div class="sb-row">
        <MRate v-bind="rest" :value="value" @change="handle" />
        <code data-testid="value">{{ value }}</code>
      </div>`,
  }),
}
export default meta

export const Playground = {}

/** MRate options. Not used anywhere in the product. */
export const HalfStars = { args: { value: 3.5, allowHalf: true } }

export const WholeStars = { args: { value: 4, allowHalf: false } }

/** Read-only display of an average score (e.g. technician CSAT on a profile card). */
export const ReadOnly = {
  render: () => ({
    components: { MRate },
    template: `
      <div class="sb-row">
        <MRate :value="4.5" disabled />
        <span><strong>4.5</strong> <span class="text-neutral-light">(128 responses)</span></span>
      </div>`,
  }),
}

export const Count = {
  render: () => ({
    components: { MRate },
    template: `
      <div class="sb-col">
        <div class="sb-row"><span class="sb-label" style="width:70px">3 stars</span><MRate :count="3" :value="2" :allow-half="false" /></div>
        <div class="sb-row"><span class="sb-label" style="width:70px">5 stars</span><MRate :count="5" :value="4" /></div>
        <div class="sb-row"><span class="sb-label" style="width:70px">10 stars</span><MRate :count="10" :value="7" :allow-half="false" /></div>
      </div>`,
  }),
}

export const CustomCharacter = {
  render: () => ({
    components: { MRate },
    template: `
      <div class="sb-col">
        <MRate :value="3" :allow-half="false"><MIcon name="check-circle" /></MRate>
        <MRate :value="2" :allow-half="false" :count="4"><span style="font-weight:600">$</span></MRate>
      </div>`,
  }),
}

/** CSAT survey card shown to the requester after a request is resolved. */
export const CsatExample = {
  name: 'CSAT Example',
  render: () => ({
    components: { MRate },
    setup() {
      const score = ref(0)
      const labels = ['Very dissatisfied', 'Dissatisfied', 'Neutral', 'Satisfied', 'Very satisfied']
      const label = computed(() => (score.value ? labels[Math.ceil(score.value) - 1] : 'Tap a star to rate'))
      return { score, labels, label }
    },
    template: `
      <div class="sb-frame" style="width:380px;padding:16px">
        <div style="font-weight:600;margin-bottom:4px">How satisfied are you with the resolution?</div>
        <div class="text-neutral-light" style="font-size:12px;margin-bottom:12px">REQ-1042 · Unable to connect to VPN from home · Resolved by Priya Nair</div>
        <div class="sb-row">
          <MRate :value="score" :allow-half="false" :tooltips="labels" style="font-size:24px" @change="score = $event" />
          <span data-testid="csat-label">{{ label }}</span>
        </div>
        <MInput type="textarea" :rows="2" placeholder="Anything we could do better? (optional)" style="margin-top:12px" />
        <div style="margin-top:12px;text-align:right"><MButton :disabled="!score">Submit feedback</MButton></div>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const stars = canvasElement.querySelectorAll('.ant-rate-star > div')
    await userEvent.click(stars[3])
    await waitFor(() => expect(canvas.getByTestId('csat-label')).toHaveTextContent('Satisfied'))
    await expect(canvas.getByRole('button', { name: /submit feedback/i })).toBeEnabled()
  },
}

/** Interaction test: clicking the 5th star sets 5; clicking it again clears (allowClear). */
export const RateBehaviour = {
  args: { value: 2, allowHalf: false },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const stars = canvasElement.querySelectorAll('.ant-rate-star > div')
    await userEvent.click(stars[4])
    await expect(args.onChange).toHaveBeenLastCalledWith(5)
    await waitFor(() => expect(canvas.getByTestId('value')).toHaveTextContent('5'))
    await waitFor(() => expect(canvasElement.querySelectorAll('.ant-rate-star-full')).toHaveLength(5))
    await userEvent.click(stars[4])
    await expect(args.onChange).toHaveBeenLastCalledWith(0)
  },
}

export const AllVariants = allVariants({
  component: MRate,
  name: 'MRate',
  base: { value: 3.5 },
  sections: [
    section('MRate', 'allowHalf', [true, false], { default: true, itemProps: (v) => ({ allowHalf: v, value: v ? 3.5 : 4 }) }),
    section('MRate', 'count', [5, 10], { default: 5 }),
    section('MRate', 'allowClear', [true, false], { default: true }),
    section('MRate', 'disabled', [false, true], { default: false }),
  ],
})
