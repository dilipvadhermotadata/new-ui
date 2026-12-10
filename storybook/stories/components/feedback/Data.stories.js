import { rulesStory } from '../../_proposed/RulesView'
import * as V from 'vue'
import { allVariants, usage as vsUsage } from '../../_shared/VariantSheet'
import { box, autoOpen, withTrigger } from '../../_shared/variant-helpers'
import { ref } from 'vue'
import { expect, userEvent, within, waitFor } from 'storybook/test'
import MNoData from '@ui/components/Data/NoData.vue'
import MDataError from '@ui/components/Data/DataError.vue'

/**
 * Empty and error states for lists, tables and widgets. `MNoData` (grey box) says
 * "nothing here yet"; `MDataError` (red box) says "we couldn't load this". The
 * default slot is the message — add a next step (create, clear filters, retry).
 * `size` adds `ant-empty-<size>` (`default`, `small`). In product screens use
 * `FlotoNoData` / `FlotoLoadingError`, which wrap these.
 */
const meta = {
  title: 'Components/Empty States',
  component: MNoData,
  subcomponents: { MDataError },
  argTypes: {
    size: { control: 'inline-radio', options: ['default', 'small'], description: 'Adds `ant-empty-<size>`.' },
    default: { control: 'text', description: 'Message (default slot).', table: { category: 'Slots' } },
  },
  args: { size: 'default', default: 'No requests match your filters' },
  render: (args) => ({
    components: { MNoData },
    setup: () => ({ args }),
    template: `<MNoData :size="args.size">{{ args.default }}</MNoData>`,
  }),
}
export default meta

export const Playground = {}

export const NoData = {
  render: () => ({
    components: { MNoData },
    template: `
      <div class="sb-frame" style="max-width:480px">
        <MNoData>
          <div>No requests match your filters</div>
          <MButton variant="link" class="mt-2">Clear filters</MButton>
        </MNoData>
      </div>`,
  }),
}

export const DataError = {
  render: () => ({
    components: { MDataError },
    template: `
      <div class="sb-frame" style="max-width:480px">
        <MDataError>
          <div>Could not load the SLA report</div>
          <MButton variant="default" class="mt-2">Retry</MButton>
        </MDataError>
      </div>`,
  }),
}

export const Sizes = {
  render: () => ({
    components: { MNoData, MDataError },
    template: `
      <div class="sb-row" style="align-items:flex-start">
        <div class="sb-frame" style="width:260px"><div class="sb-label">NoData · default</div><MNoData>No attachments</MNoData></div>
        <div class="sb-frame" style="width:260px"><div class="sb-label">NoData · small</div><MNoData size="small">No attachments</MNoData></div>
        <div class="sb-frame" style="width:260px"><div class="sb-label">DataError · small</div><MDataError size="small">Widget failed to load</MDataError></div>
      </div>`,
  }),
}

/** Error → Retry → empty list: the usual sequence when a widget recovers. */
export const RetryToEmpty = {
  render: () => ({
    components: { MNoData, MDataError },
    setup: () => ({ failed: ref(true) }),
    template: `
      <div class="sb-frame" style="max-width:480px">
        <MDataError v-if="failed">
          <div>Could not load "My open approvals"</div>
          <MButton variant="default" class="mt-2" @click="failed = false">Retry</MButton>
        </MDataError>
        <MNoData v-else>You have no pending approvals</MNoData>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: 'Retry' }))
    await waitFor(async () => expect(await canvas.findByText('You have no pending approvals')).toBeVisible())
  },
}

// CODE SUGGESTED rules (stories/_proposed/rules-code-d.js), before All variants.
export const Rules = rulesStory('EmptyState')

/** Empty-state sizes for MNoData and MDataError, with product usage. */
export const AllVariants = allVariants({
  component: MNoData,
  name: 'MNoData',
  slot: 'No data',
  wrap: box(220),
  intro: 'Both are used once in the product. Screens use FlotoNoData (69 files) and FlotoLoadError (24) instead.',
  sections: [
    { title: 'MNoData size', prop: 'size', default: 'default', values: ['default', 'small'] },
    {
      title: 'MDataError size',
      items: ['default', 'small'].map((s) => ({
        label: s,
        component: MDataError,
        props: { size: s },
        slot: 'Failed to load',
        count: s === 'default' ? vsUsage.components.MDataError?.uses ?? 0 : 0,
      })),
    },
  ],
})
