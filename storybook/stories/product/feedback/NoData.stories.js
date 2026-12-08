import FlotoNoData from '@components/_base-no-data.vue'
import { ensureBaseComponentMessages } from '@sb/fixtures/base-components.js'
import { autoVariants } from '../../_shared/AutoVariants'

ensureBaseComponentMessages()

/**
 * Empty state for lists, panels and pickers. The default `flotomate` type is a
 * compact info line (message slot + optional action slot); any other `type`
 * renders the library's illustrated `MNoData`. `size="small"` uses an `h5`.
 *
 * Use it when a request succeeded with no rows; for failures use `FlotoLoadError`.
 */
const meta = {
  title: 'App Components/Feedback & Loading/No Data',
  component: FlotoNoData,
  argTypes: {
    type: { control: 'inline-radio', options: ['flotomate', 'illustrated'], description: '`flotomate` = info line; anything else = `MNoData`.' },
    size: { control: 'inline-radio', options: [undefined, 'small'], description: 'Attr: `small` = `h5` heading.' },
    message: { control: false, description: 'Message text (flotomate type).', table: { category: 'Slots' } },
    action: { control: false, description: 'Call to action under the message (flotomate type).', table: { category: 'Slots' } },
    default: { control: false, description: 'Content passed to `MNoData` (other types).', table: { category: 'Slots' } },
  },
  args: { type: 'flotomate', size: undefined },
  render: (args) => ({
    components: { FlotoNoData },
    setup: () => ({ args }),
    template: `
      <div class="sb-frame flex flex-col" style="width:560px; min-height:220px">
        <FlotoNoData v-bind="args" />
      </div>`,
  }),
}
export default meta

export const Playground = {}
export const Small = { args: { size: 'small' } }

export const CustomMessageAndAction = {
  render: () => ({
    template: `
      <div class="sb-frame flex flex-col" style="width:560px; min-height:220px">
        <FlotoNoData>
          <template #message>No incidents match “VPN” in Finance</template>
          <template #action>
            <div class="flex justify-center mt-3"><MButton>Create Incident</MButton></div>
          </template>
        </FlotoNoData>
      </div>`,
  }),
}

/** Any non-`flotomate` type renders the illustrated `MNoData`. */
export const Illustrated = { args: { type: 'illustrated' } }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoNoData', { only: ['size'] })
