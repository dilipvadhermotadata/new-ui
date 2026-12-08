import { ref } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import { usePreferenceStore } from '@state/preference/preferenceStore'
import FlotoAttachment from '@components/_base-file-picker.vue'
import { autoVariants } from '../../_shared/AutoVariants'

/** Server-shaped attachments as stored on a ticket (`FileAttachmentRest`). */
const ATTACHMENTS = [
  { id: 501, realName: 'vpn-error-screenshot.png', refFileName: 'a1b2c3-vpn-error-screenshot.png', size: 248_320 },
  { id: 502, realName: 'anyconnect-diagnostics.log', refFileName: 'd4e5f6-anyconnect-diagnostics.log', size: 1_204_224 },
]

/** The tenant's max upload size normally comes from `/preference`; seed it for the stories. */
const withTenantPreferences = (story) => {
  const store = usePreferenceStore()
  store.$patch((s) => {
    s.preference.tenantPreferences = { ...s.preference.tenantPreferences, maxFileSize: { value: 25 } }
  })
  return story()
}

/**
 * Attachment field (`FlotoAttachment`): uploads each picked file to
 * `/upload/file`, keeps `v-model` as the server's `{ realName, refFileName, id,
 * size }` list, and enforces the tenant's size/extension/MIME rules. Renders as a
 * button, a paperclip link (`asLink`) or a drop zone (`dragDrop`). With
 * `localOnly` it uploads nothing and returns raw `File`s for the caller to post.
 */
const meta = {
  title: 'App Components/Forms/File Picker',
  component: FlotoAttachment,
  decorators: [withTenantPreferences],
  parameters: {
    mockApi: [
      {
        method: 'post',
        url: /\/upload\/file/,
        delay: 400,
        response: { id: 601, realName: 'upload.pdf', refFileName: 'z9y8-upload.pdf', size: 52_000 },
      },
    ],
  },
  argTypes: {
    modelValue: { control: 'object', description: 'Uploaded attachments (`v-model`)' },
    buttonText: { control: 'text', description: 'Defaults to “Attach Files”' },
    variant: { control: 'select', options: ['neutral', 'default', 'primary', 'neutral-lighter'], description: 'Button variant' },
    asLink: { control: 'boolean', description: 'Paperclip link instead of a button' },
    showLabel: { control: 'boolean', description: 'Text next to the paperclip (asLink)' },
    dragDrop: { control: 'boolean', description: 'Drop zone instead of a button' },
    dropzoneHint: { control: 'text', description: 'Overrides “types · max size” line under the drop zone' },
    localOnly: { control: 'boolean', description: 'Do not upload; `v-model` gets raw File objects' },
    multiple: { control: 'boolean' },
    maxFiles: { control: 'number' },
    allowedExtensions: { control: 'object', description: 'e.g. `["pdf","png"]`' },
    onlyFileWithoutExtension: { control: 'boolean' },
    showUploadList: { control: 'boolean' },
    onlyList: { control: 'boolean', description: 'Only the list, no trigger' },
    disabled: { control: 'boolean' },
    preview: { control: 'boolean', description: 'Show the trigger even when disabled' },
    ignorePreferenceValidation: { control: 'boolean', description: 'Skip tenant size/type rules' },
    usePublicApi: { control: 'boolean' },
    uploadApi: { control: 'text' },
    onChange: { action: 'change', table: { category: 'Events' } },
    'onUpload-start': { action: 'upload-start', table: { category: 'Events' } },
    'onUpload-done': { action: 'upload-done', table: { category: 'Events' } },
    'onUpload-error': { action: 'upload-error', table: { category: 'Events' } },
    'after-button': { control: false, table: { category: 'Slots' } },
  },
  args: {
    modelValue: ATTACHMENTS,
    asLink: false,
    dragDrop: false,
    localOnly: false,
    disabled: false,
    showUploadList: true,
    variant: 'neutral',
    onChange: fn(),
  },
  render: (args) => ({
    components: { FlotoAttachment },
    setup() {
      const files = ref(args.modelValue)
      return { args, files }
    },
    template: `
      <div style="width:460px">
        <FlotoAttachment v-bind="args" v-model="files" />
      </div>`,
  }),
}
export default meta

export const Playground = {}

export const Empty = { args: { modelValue: [] } }

export const AsLink = { name: 'As link', args: { asLink: true } }

export const DragDrop = { name: 'Drag and drop', args: { dragDrop: true, modelValue: [], allowedExtensions: ['pdf', 'png', 'jpg', 'log'] } }

export const Disabled = { args: { disabled: true } }

/** `localOnly`: files are kept client-side and listed with their size. */
export const LocalOnly = {
  name: 'Local only',
  args: { localOnly: true, dragDrop: true, modelValue: [], buttonText: 'Choose a CSV to import users' },
  play: async ({ canvasElement, args }) => {
    const input = canvasElement.querySelector('input[type="file"]')
    const file = new File(['name,email\nSofia Rossi,sofia.rossi@example.com'], 'users.csv', { type: 'text/csv' })
    await userEvent.upload(input, file)
    const canvas = within(canvasElement)
    await waitFor(() => expect(canvas.getByText('users.csv')).toBeVisible())
    await waitFor(() => expect(args.onChange).toHaveBeenCalled())
  },
}

/** Removing an uploaded file asks for confirmation first. */
export const RemoveAsksForConfirmation = {
  name: 'Remove asks for confirmation',
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    await waitFor(() => expect(canvas.getByText(/vpn-error-screenshot/)).toBeVisible())
    const removeBtn =
      canvas.queryAllByRole('button', { name: /remove|delete/i })[0] ||
      canvasElement.querySelector('.anticon-delete, [aria-label*="emove"], .remove-file')
    // The delete button only takes clicks while the row is hovered (CSS :hover,
    // which test tools cannot trigger): hover the row, then click the button directly.
    await userEvent.hover(canvas.getByText(/vpn-error-screenshot/))
    removeBtn.click()
    await waitFor(() => expect(document.getElementById('yes-btn')).toBeVisible())
    await userEvent.click(document.getElementById('no-btn'))
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoAttachment')
