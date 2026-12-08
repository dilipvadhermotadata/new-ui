import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoExportPopover from '@components/_base-export-popover.vue'
import { autoVariants } from '../../_shared/AutoVariants'

const later = (ms = 600) => () => new Promise((r) => setTimeout(r, ms))

/**
 * Download / Export panel for dashboards and reports. *Download* returns the
 * file now (PDF or image, optional password for PDFs); *Export* emails it to
 * recipients. The caller supplies `downloadFn` / `exportFn` (each receives
 * `{ format, emails, enabled, protectedPassword }` and returns a promise); the
 * `image` format is handed back through `@download-image` because the caller
 * captures it from the live DOM.
 */
const meta = {
  title: 'App Components/Actions/Export Popover',
  component: FlotoExportPopover,
  argTypes: {
    title: { control: 'text', description: 'Panel heading; defaults to “Export”' },
    formats: { control: 'object', description: '`{ text, value, icon }[]`; defaults to Image + PDF' },
    downloadFn: { control: false, description: 'Required. Called on Download' },
    exportFn: { control: false, description: 'Required. Called on Export (email)' },
    'onDownload-image': { action: 'download-image', table: { category: 'Events' } },
    trigger: { control: false, description: 'Element that opens the popover', table: { category: 'Slots' } },
  },
  args: {
    title: 'Export Dashboard',
    downloadFn: fn(later()),
    exportFn: fn(later()),
    'onDownload-image': fn(),
  },
  render: (args) => ({
    components: { FlotoExportPopover },
    setup: () => ({ args }),
    template: `
      <div style="padding-left:420px">
        <FlotoExportPopover v-bind="args">
          <template #trigger>
            <MButton shape="circle" variant="neutral-lighter" :shadow="false" aria-label="Export dashboard">
              <MIcon name="file-export" />
            </MButton>
          </template>
        </FlotoExportPopover>
      </div>`,
  }),
}
export default meta

export const Playground = {}

/** Spreadsheet-style formats instead of Image/PDF. */
export const CustomFormats = {
  name: 'Custom formats',
  args: {
    title: 'Export Report',
    formats: [
      { text: 'CSV', value: 'csv', icon: 'file-csv' },
      { text: 'Excel', value: 'xlsx', icon: 'file-excel' },
      { text: 'PDF', value: 'pdf', icon: 'file-alt' },
    ],
  },
}

const open = async (canvasElement) => {
  await userEvent.click(within(canvasElement).getByRole('button', { name: 'Export dashboard' }))
  const body = within(document.body)
  await waitFor(() => expect(body.getByText('Export Dashboard')).toBeVisible())
  return body
}

/** Opens on click; default format is PDF and Download calls `downloadFn`. */
export const DownloadPdf = {
  name: 'Download PDF',
  play: async ({ canvasElement, args }) => {
    const body = await open(canvasElement)
    await userEvent.click(body.getByRole('button', { name: /^Download$/ }))
    await waitFor(() => expect(args.downloadFn).toHaveBeenCalledWith(expect.objectContaining({ format: 'pdf' })))
  },
}

/** Picking Image hands back to the caller via `download-image`. */
export const DownloadImage = {
  name: 'Download image',
  play: async ({ canvasElement, args }) => {
    const body = await open(canvasElement)
    await userEvent.click(body.getByText('Image'))
    await userEvent.click(body.getByRole('button', { name: /^Download$/ }))
    await waitFor(() => expect(args['onDownload-image']).toHaveBeenCalled())
    expect(args.downloadFn).not.toHaveBeenCalled()
  },
}

/** Export tab requires at least one recipient: submitting empty fails validation. */
export const ExportRequiresRecipients = {
  name: 'Export requires recipients',
  play: async ({ canvasElement, args }) => {
    const body = await open(canvasElement)
    await userEvent.click(body.getByRole('tab', { name: 'Export' }))
    await waitFor(() => expect(body.getByText(/Email/)).toBeVisible())
    await userEvent.click(body.getAllByRole('button', { name: /^Export$/ }).at(-1))
    await waitFor(() => expect(document.querySelector('.ant-form-item-has-error, .ant-form-item-explain-error')).not.toBeNull())
    expect(args.exportFn).not.toHaveBeenCalled()
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoExportPopover')
