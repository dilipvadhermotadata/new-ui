import FlotoLoadError from '@components/_base-loading-error.vue'
import { ensureBaseComponentMessages } from '@sb/fixtures/base-components.js'
import { autoVariants } from '../../_shared/AutoVariants'

ensureBaseComponentMessages()

/**
 * Inline error state for a section that failed to load (registered as
 * `FlotoLoadError`). Shows a red message with an alert icon; the default slot
 * (e.g. a Retry button) is hidden for `authorizationError`. `size="small"`
 * renders an `h5` instead of an `h1` for panels and drawers.
 *
 * For an empty-but-successful result use `FlotoNoData`; for transient failures
 * of an action use a toast.
 */
const meta = {
  title: 'App Components/Feedback & Loading/Loading Error',
  component: FlotoLoadError,
  argTypes: {
    message: { control: 'text', description: 'Custom message; defaults to the translated loading/authorization error.' },
    authorizationError: { control: 'boolean', description: 'Permission-denied wording; hides the default slot.' },
    useMarginTop: { control: 'boolean', description: 'Top margin on the heading.' },
    size: { control: 'inline-radio', options: [undefined, 'small'], description: 'Attr: `small` renders `h5` instead of `h1`.' },
    default: { control: false, description: 'Actions under the message (e.g. Retry).', table: { category: 'Slots' } },
  },
  args: { message: undefined, authorizationError: false, useMarginTop: true, size: 'small' },
  render: (args) => ({
    components: { FlotoLoadError },
    setup: () => ({ args }),
    template: `
      <div class="sb-frame flex flex-col" style="width:560px; min-height:200px">
        <FlotoLoadError v-bind="args">
          <MButton variant="neutral-lightest" class="mt-3" :shadow="false"><MIcon name="sync" class="mr-1" /> Retry</MButton>
        </FlotoLoadError>
      </div>`,
  }),
}
export default meta

export const Playground = {}
export const Large = { args: { size: undefined } }
export const AuthorizationError = { args: { authorizationError: true } }
export const CustomMessage = { args: { message: 'Could not load the SLA timeline for INC-1042.' } }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoLoadError')
