import { ref } from 'vue'
import { expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoContentLoader from '@components/_base-content-loader.vue'
import { autoVariants, box } from '../../_shared/AutoVariants'

const SKELETONS = [
  undefined,
  'detail',
  'detail-v2',
  'table',
  'chart',
  'kpi',
  'ai',
  'form',
  'list',
  'profile-form',
  'card',
  'card-list',
  'overview',
  'audit',
  'workflow',
  'graph',
  'admin-shell',
]

/**
 * Swaps a skeleton in while `loading` is true, then fades the real content in.
 * Wrap any panel that fetches data; pick the `skeleton` that matches the final
 * layout (see *Product/Feedback/Skeletons*). Loading state goes through the
 * global loading store, so a quick true→false flip never flashes a skeleton.
 */
const meta = {
  title: 'App Components/Feedback & Loading/Content Loader',
  component: FlotoContentLoader,
  argTypes: {
    loading: { control: 'boolean', description: 'Show the skeleton instead of the default slot (required)' },
    skeleton: { control: 'select', options: SKELETONS, description: 'Which skeleton to show; empty = default skeleton' },
    skeletonProps: { control: 'object', description: 'Props passed to the skeleton (currently used by `detail-v2`)' },
    classes: { control: 'text', description: 'Extra classes on the wrapper' },
    height: { control: 'number', description: 'Legacy, unused by the current markup' },
    width: { control: 'text', description: 'Legacy, unused by the current markup' },
    default: { control: false, description: 'Content shown once loaded', table: { category: 'Slots' } },
    waiting: { control: false, description: 'Replaces the skeleton entirely', table: { category: 'Slots' } },
  },
  args: { loading: true, skeleton: 'list', classes: '', skeletonProps: {} },
  render: (args) => ({
    components: { FlotoContentLoader },
    setup: () => ({ args }),
    template: `
      <div class="sb-frame" style="min-height:240px;display:flex;flex-direction:column">
        <FlotoContentLoader v-bind="args">
          <h5 class="mb-2">INC-1042 · VPN disconnects every 10 minutes</h5>
          <p class="text-neutral-regular mb-0">Requester Priya Nair (Finance) reports the Cisco AnyConnect client drops the tunnel on the Bengaluru Wi-Fi. Assigned to Network Team.</p>
        </FlotoContentLoader>
      </div>`,
  }),
}
export default meta

export const Playground = {}

export const Loaded = { args: { loading: false } }

export const TableSkeleton = { name: 'Table skeleton', args: { skeleton: 'table' } }
export const FormSkeleton = { name: 'Form skeleton', args: { skeleton: 'form' } }
export const DefaultSkeleton = { name: 'Default skeleton', args: { skeleton: undefined } }

/** `#waiting` slot replaces the skeleton with your own placeholder. */
export const CustomWaitingSlot = {
  name: 'Custom #waiting slot',
  render: () => ({
    components: { FlotoContentLoader },
    template: `
      <FlotoContentLoader :loading="true">
        <template #waiting>
          <div class="flex items-center gap-2 text-neutral-regular"><MIcon name="spinner-third" class="fa-spin" /> Fetching SLA timers…</div>
        </template>
        <div>never shown</div>
      </FlotoContentLoader>`,
  }),
}

/** Simulates a fetch: skeleton first, content when the button is clicked. */
export const ToggleLoading = {
  name: 'Toggle loading',
  render: () => ({
    components: { FlotoContentLoader },
    setup() {
      const loading = ref(true)
      return { loading }
    },
    template: `
      <div class="sb-col">
        <div><MButton id="toggle" size="small" @click="loading = !loading">{{ loading ? 'Finish loading' : 'Reload' }}</MButton></div>
        <div class="sb-frame" style="min-height:200px;display:flex;flex-direction:column">
          <FlotoContentLoader :loading="loading" skeleton="list">
            <ul class="mb-0">
              <li>REQ-2201 · New laptop for joiner – Sofia Rossi</li>
              <li>REQ-2202 · Access to Finance shared drive</li>
              <li>REQ-2203 · Replace broken monitor – Dubai office</li>
            </ul>
          </FlotoContentLoader>
        </div>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    expect(canvas.queryByText(/REQ-2201/)).toBeNull()
    await userEvent.click(canvas.getByRole('button', { name: 'Finish loading' }))
    await waitFor(() => expect(canvas.getByText(/REQ-2201/)).toBeVisible())
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoContentLoader', {
  auto: false,
  args: { loading: true },
  sections: [
    {
      title: 'skeleton (while loading)',
      hint: 'which loading skeleton each page asks for',
      prop: 'skeleton',
      values: ['form', 'detail-v2', 'list', 'card-list', 'chart', 'profile-form', 'workflow', 'audit', 'card', 'kpi', 'overview', 'graph', 'admin-shell', 'ai'],
      wrap: box('260px'),
    },
  ],
})
