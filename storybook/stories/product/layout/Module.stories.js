import { expect, within, waitFor } from 'storybook/test'
import FlotoModule from '@components/_base-module.vue'
import { autoVariants } from '../../_shared/AutoVariants'

const overrideRoute = (delay = 0) => ({ url: /override\/lang\/data/, delay, response: {} })

/**
 * Root wrapper of every module's `main.vue` (`<FlotoModule><RouterView/></FlotoModule>`).
 * Before rendering its default slot it loads the module's translations for the
 * current locale plus tenant label overrides (`GET api/public/override/lang/data/{locale}`),
 * showing the `#loading` slot meanwhile. Results are cached per locale + module,
 * so remounts render instantly.
 *
 * Only for module roots — pages and components never need it.
 */
const meta = {
  title: 'App Components/Layout/Module',
  component: FlotoModule,
  parameters: { mockApi: [overrideRoute()] },
  argTypes: {
    layout: { control: 'text', description: 'Layout name/component the route renders in (read by the router layer).' },
    default: { control: false, description: 'Module content (usually `<RouterView />`), rendered once translations are loaded.', table: { category: 'Slots' } },
    loading: { control: false, description: 'Shown while translations load (e.g. a skeleton).', table: { category: 'Slots' } },
  },
  args: { layout: 'layout' },
  render: (args) => ({
    components: { FlotoModule },
    setup: () => ({ args }),
    template: `
      <div class="sb-frame" style="width:640px; min-height:160px">
        <FlotoModule v-bind="args">
          <template #loading>
            <div data-testid="loading" class="flex items-center gap-2 text-neutral-light">
              <MIcon name="sync" spin /> Loading Problem Management…
            </div>
          </template>
          <div data-testid="module-content">
            <h4>Problem Management</h4>
            <p class="text-neutral-light">PRB-311 Recurring VPN authentication failures · Root cause analysis in progress</p>
          </div>
        </FlotoModule>
      </div>`,
  }),
}
export default meta

/** Translations resolved: the module content renders. */
export const Loaded = {
  play: async ({ canvasElement }) => {
    await waitFor(async () => expect(await within(canvasElement).findByTestId('module-content')).toBeVisible())
  },
}

/**
 * Slow override endpoint (2 s, mocked): the `#loading` slot shows first.
 * (Cached per locale — reload the story to see the loading state again.)
 */
export const LoadingState = {
  parameters: { mockApi: [overrideRoute(2000)] },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoModule')
