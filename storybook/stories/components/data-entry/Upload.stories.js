import { ref } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import MUpload from '@ui/components/Upload/Upload.vue'
import { h as hVs, resolveComponent as rcVs } from 'vue'
import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { section, notProps, width, compact } from './_variant-items'

// MUpload always binds Ant's deprecated `remove` prop (its own `handleRemove`), so
// ant-design-vue logs a dev-only deprecation via console.error on every render —
// in the product too. It is a UI-library issue, so this file mutes exactly that
// message and nothing else.
if (typeof window !== 'undefined' && !window.__sbMutedUploadRemoveWarning) {
  window.__sbMutedUploadRemoveWarning = true
  const original = console.error
  console.error = (...a) => {
    if (a.some((x) => typeof x === 'string' && /\[ant-design-vue: Upload\] `remove` props is deprecated/.test(x))) return
    original.apply(console, a)
  }
}

// No real upload happens in Storybook: `customRequest` fakes a short upload with
// progress, and the "fails" variant rejects. The product wraps this in
// `FlotoAttachment` / `_base-file-picker`, which adds the attachment API.
const fakeUpload = ({ file, onProgress, onSuccess }) => {
  let percent = 0
  const timer = setInterval(() => {
    percent += 25
    onProgress({ percent })
    if (percent >= 100) {
      clearInterval(timer)
      onSuccess({ refFileName: `att-${file.uid}`, realName: file.name }, file)
    }
  }, 120)
}
const failingUpload = ({ onError }) => setTimeout(() => onError(new Error('Upload failed')), 300)

const EXISTING = [
  { uid: '-1', name: 'vpn-error-screenshot.png', status: 'done', url: '#' },
  { uid: '-2', name: 'outlook-crash-log.txt', status: 'done', url: '#' },
  { uid: '-3', name: 'network-diagram.pdf', status: 'error', response: 'Server error' },
]

/**
 * Attaches files to tickets, comments and knowledge articles. Wraps Ant's
 * `Upload`; the default slot is the trigger (button, link or drop zone) and the
 * file list renders underneath. In product forms prefer `FlotoAttachment`, which
 * talks to the attachment API and enforces size/extension rules.
 */
const meta = {
  title: 'Components/Upload',
  component: MUpload,
  argTypes: {
    accept: { control: 'text', description: 'Native `accept` filter, e.g. `.png,.pdf`.' },
    action: { control: 'text', description: 'Upload URL (unused here — `customRequest` fakes the upload).' },
    multiple: { control: 'boolean' },
    disabled: { control: 'boolean' },
    directory: { control: 'boolean', description: 'Pick a whole folder.' },
    listType: { control: 'inline-radio', options: ['text', 'picture', 'picture-card'] },
    showUploadList: { control: 'boolean', description: 'Render the file list (or `{ showRemoveIcon … }`).' },
    openFileDialogOnClick: { control: 'boolean' },
    name: { control: 'text', description: 'Form field name of the file part.' },
    withCredentials: { control: 'boolean' },
    defaultFileList: { control: 'object', description: 'Initial files (uncontrolled).' },
    fileList: { control: 'object', description: 'Controlled file list.' },
    beforeUpload: { control: false, description: 'Return `false` to keep the file locally without uploading.' },
    customRequest: { control: false, description: 'Replace the XHR upload.' },
    headers: { control: 'object' },
    data: { control: 'object' },
    confirmBeforeRemove: { control: 'boolean', description: 'Declared but not used by the component.' },
    onChange: { action: 'change', description: '`{ file, fileList }` on every status change.', table: { category: 'Events' } },
    onRemove: { action: 'remove', table: { category: 'Events' } },
    onPreview: { action: 'preview', table: { category: 'Events' } },
    default: { control: false, description: 'Trigger element.', table: { category: 'Slots' } },
  },
  args: {
    multiple: true,
    disabled: false,
    listType: 'text',
    showUploadList: true,
    openFileDialogOnClick: true,
    customRequest: fakeUpload,
    onChange: fn(),
    onRemove: fn(),
  },
  render: (args) => ({
    components: { MUpload },
    setup: () => ({ args }),
    template: `
      <div style="width:420px">
        <MUpload v-bind="args">
          <MButton variant="default" :disabled="args.disabled"><MIcon name="upload" class="mr-2" />Attach Files</MButton>
        </MUpload>
      </div>`,
  }),
}
export default meta

export const Playground = {}

const uploadTrigger = (item) =>
  item.label === 'picture-card'
    ? hVs('div', null, '+ Upload')
    : hVs(rcVs('MButton'), { variant: 'default' }, () => 'Upload')
/** MUpload list types and options, with product usage. */
export const AllVariants = allVariants({
  component: MUpload,
  name: 'MUpload',
  base: { customRequest: fakeUpload },
  slot: uploadTrigger,
  wrap: width(300),
  sections: [
    section('MUpload', 'listType', ['text', 'picture', 'picture-card'], { default: 'text', props: { defaultFileList: EXISTING.slice(0, 2) } }),
    section('MUpload', 'showUploadList', [true, false], { default: true, props: { defaultFileList: EXISTING.slice(0, 2) } }),
    section('MUpload', 'multiple', [false, true], { default: false }),
    section('MUpload', 'disabled', [false, true], { default: false }),
  ],
})

export const WithFileList = { args: { defaultFileList: EXISTING } }

/** Drop zone: the whole dashed area is the trigger; files can be dropped on it. */
export const DragArea = {
  render: (args) => ({
    components: { MUpload },
    setup: () => ({ args }),
    template: `
      <div style="width:480px">
        <MUpload v-bind="args" class="block w-full">
          <div
            class="flex flex-col items-center justify-center gap-1 rounded-md p-6 text-center cursor-pointer"
            style="border:1px dashed var(--border-color); width:440px"
          >
            <MIcon name="upload" size="lg" class="text-primary" />
            <div class="font-semibold">Drop files here or <span class="text-primary">browse</span></div>
            <div class="text-neutral-light" style="font-size:12px">PNG, JPG, PDF, TXT · up to 10 MB each</div>
          </div>
        </MUpload>
      </div>`,
  }),
  args: { accept: '.png,.jpg,.pdf,.txt' },
}

export const AsLink = {
  render: (args) => ({
    components: { MUpload },
    setup: () => ({ args }),
    template: `
      <MUpload v-bind="args">
        <a class="text-neutral"><MIcon name="paperclip" class="mr-1" />Add attachment</a>
      </MUpload>`,
  }),
}

export const PictureList = {
  args: {
    listType: 'picture',
    defaultFileList: [{ uid: '-1', name: 'printer-error-panel.png', status: 'done', url: '/favicon.ico', thumbUrl: '/favicon.ico' }],
  },
}

export const Disabled = { args: { disabled: true, defaultFileList: EXISTING.slice(0, 2) } }

export const HiddenFileList = { args: { showUploadList: false } }

/** Upload error: the file stays in the list, marked red. */
export const UploadFails = {
  args: { customRequest: failingUpload },
  play: async ({ canvasElement }) => {
    const input = canvasElement.querySelector('input[type="file"]')
    await userEvent.upload(input, new File(['log'], 'agent-install.log', { type: 'text/plain' }))
    await waitFor(() => expect(canvasElement.querySelector('.ant-upload-list-item-error')).toBeTruthy(), { timeout: 3000 })
  },
}

/** Selecting a file adds it to the list, shows progress, then marks it done. */
export const SelectFile = {
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    const input = canvasElement.querySelector('input[type="file"]')
    await userEvent.upload(input, new File(['(screenshot)'], 'blue-screen.png', { type: 'image/png' }))
    await waitFor(() => expect(canvas.getByText('blue-screen.png')).toBeVisible())
    await waitFor(() => expect(canvasElement.querySelector('.ant-upload-list-item-done')).toBeTruthy(), { timeout: 3000 })
    await expect(args.onChange).toHaveBeenCalled()
  },
}

/** Removing a file from the list emits `remove`. */
export const RemoveFile = {
  args: { defaultFileList: EXISTING.slice(0, 1) },
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await waitFor(() => expect(canvas.getByText('vpn-error-screenshot.png')).toBeVisible())
    const remove = canvasElement.querySelector('.ant-upload-list-item-actions button, .ant-upload-list-item-card-actions-btn')
    await userEvent.click(remove)
    await expect(args.onRemove).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(canvas.queryByText('vpn-error-screenshot.png')).toBeNull())
  },
}
