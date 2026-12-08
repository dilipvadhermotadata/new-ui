import { expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoDownloadLink from '@components/_base-download-link.vue'
import { autoVariants } from '../../_shared/AutoVariants'

const blob = () => new Blob(['ServiceOps agent build'], { type: 'application/octet-stream' })

/**
 * Clickable that downloads a file through the authenticated API client (so the
 * token is sent) and shows a spinner while it runs. With
 * `allowBackgroundDownload` the server generates the file and a notification
 * reports the reference id instead. For a plain public URL use a normal `<a download>`.
 */
const meta = {
  title: 'App Components/Actions/Download Link',
  component: FlotoDownloadLink,
  argTypes: {
    url: { control: 'text', description: 'API path of the file (required)' },
    fileName: { control: 'text', description: 'Fallback file name when the response has none (required)' },
    title: { control: 'text', description: 'Link text and aria-label' },
    allowBackgroundDownload: { control: 'boolean', description: 'Ask the server to generate the file in the background' },
    default: { control: false, description: 'Link content; receives `{ downloading }`', table: { category: 'Slots' } },
    trigger: { control: false, description: 'Replaces spinner + content; receives `{ downloading }`', table: { category: 'Slots' } },
  },
  args: {
    url: '/download/file/agent-build-windows-x64.zip',
    fileName: 'serviceops-agent-windows-x64.zip',
    title: 'Download Windows agent (x64)',
    allowBackgroundDownload: false,
  },
  parameters: {
    mockApi: [{ url: /\/download\/file\//, delay: 1200, response: blob }],
  },
  render: (args) => ({
    components: { FlotoDownloadLink },
    setup: () => ({ args }),
    template: '<FlotoDownloadLink v-bind="args" />',
  }),
}
export default meta

export const Playground = {}

/** Custom content through the default slot, as the header Help button does. */
export const ButtonContent = {
  name: 'Button content',
  render: (args) => ({
    components: { FlotoDownloadLink },
    setup: () => ({ args }),
    template: `
      <FlotoDownloadLink :url="args.url" :file-name="args.fileName" title="Agent build">
        <template #default="{ downloading }">
          <MButton variant="default" :disabled="downloading">
            <MIcon name="download" class="mr-1" /> {{ downloading ? 'Preparing…' : 'Download agent' }}
          </MButton>
        </template>
      </FlotoDownloadLink>`,
  }),
}

/** Background generation: the server queues the export and returns a reference. */
export const BackgroundDownload = {
  name: 'Background download',
  args: { url: '/report/export/sla-breaches', fileName: 'sla-breaches.xlsx', title: 'Export SLA breaches', allowBackgroundDownload: true },
  parameters: {
    mockApi: [{ url: /\/report\/export\//, delay: 800, response: { referenceId: 'EXP-20261204-0042' } }],
  },
}

/** Clicking shows a spinner until the request finishes. */
export const ShowsSpinnerWhileDownloading = {
  name: 'Shows spinner while downloading',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: /Download Windows agent/ }))
    await waitFor(() => expect(canvasElement.querySelector('.fa-spin')).not.toBeNull())
    await waitFor(() => expect(canvasElement.querySelector('.fa-spin')).toBeNull(), { timeout: 5000 })
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoDownloadLink')
