import { ref, onMounted, onBeforeUnmount } from 'vue'
import { expect, userEvent, within, waitFor } from 'storybook/test'
import emitter from '@utils/emitter'
import { pressKey } from '../../_shared/keys'
import FlotoShortcutHandler from '@components/_base-shortcut-handler.vue'
import { withLicense, withPreference, ACTIVE_LICENSE } from '@sb/fixtures/base-components.js'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * App-level keyboard shortcut host (mounted once in the main and support-portal
 * layouts). It binds every shortcut in `SHORTCUT_MAP` the user may use —
 * filtered by license, allowed modules and the **Keyboard shortcuts**
 * preference — via Mousetrap, and turns each key press into an emitter command
 * (`create_request`, `show_shortcut_help`, `next-page` …) that pages listen for.
 * Route shortcuts (`c r` → create request) navigate directly. It also renders
 * the single shortcuts-help popover (`emitter.emit('show_shortcut_popover')`).
 *
 * Purely technical: it has no UI of its own. This demo logs the commands it emits.
 */
const meta = {
  title: 'App Components/Utilities/Shortcut Handler',
  component: FlotoShortcutHandler,
  decorators: [
    withPreference({ shortcutEnabled: true, myAllowedModules: ['request', 'problem', 'change', 'asset'] }),
    withLicense(ACTIVE_LICENSE),
  ],
  argTypes: {
    isPortal: { control: 'boolean', description: 'Support-portal shortcut set (requester routes).' },
    default: { control: false, description: 'The app layout.', table: { category: 'Slots' } },
  },
  args: { isPortal: false },
  render: (args) => ({
    components: { FlotoShortcutHandler },
    setup() {
      const log = ref([])
      const COMMANDS = ['show_shortcut_help', 'search', 'next-page', 'previous-page', 'refresh', 'move_up', 'move_down']
      const handlers = COMMANDS.map((c) => [c, () => log.value.unshift(c)])
      onMounted(() => handlers.forEach(([c, h]) => emitter.on(c, h)))
      onBeforeUnmount(() => handlers.forEach(([c, h]) => emitter.off(c, h)))
      const showHelp = () => emitter.emit('show_shortcut_popover', { position: { x: 40, y: 120 } })
      return { args, log, showHelp }
    },
    template: `
      <FlotoShortcutHandler v-bind="args">
        <div class="sb-frame" style="width:560px; min-height:200px">
          <p class="mb-2">Press <kbd>Alt</kbd>+<kbd>F1</kbd> (shortcut help) or other app shortcuts while this frame has focus.</p>
          <MButton data-shortcut-trigger variant="neutral-lightest" :shadow="false" data-testid="help" @click="showHelp">
            <MIcon name="keyboard" class="mr-1" /> Show keyboard shortcuts
          </MButton>
          <div class="mt-3 text-sm" data-testid="log">
            <div class="sb-label">Emitted commands</div>
            <div v-if="!log.length" class="text-neutral-light">— none yet —</div>
            <code v-for="(c, i) in log" :key="i" class="block">{{ c }}</code>
          </div>
        </div>
      </FlotoShortcutHandler>`,
  }),
}
export default meta

/** A bound key press becomes an emitter command. */
export const KeyPressEmitsCommand = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await canvas.findByTestId('log')
    // Mousetrap reads keyCode, which userEvent does not set; press it like a browser.
    await pressKey(document.body, 'F1', { altKey: true })
    await waitFor(() => expect(canvas.getByTestId('log')).toHaveTextContent('show_shortcut_help'), { timeout: 2000 })
  },
}

/** The help popover lists the shortcuts this user actually has. */
export const ShortcutsPopover = {
  play: async ({ canvasElement }) => {
    await userEvent.click(await within(canvasElement).findByTestId('help'))
    await waitFor(() => expect(within(document.body).getByText(/^keyboard shortcuts$/i)).toBeVisible())
  },
}

export const SupportPortal = { args: { isPortal: true } }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoShortcutHandler')
