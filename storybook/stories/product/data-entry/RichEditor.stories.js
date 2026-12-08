import { fn } from 'storybook/test'
import FlotoRichEditor from '@/editor/rich-editor.vue'
import { autoVariants } from '../../_shared/AutoVariants'

const CONTENT = `
<p><strong>Summary:</strong> VPN disconnects every 10–15 minutes for the Network team.</p>
<p>Steps already tried:</p>
<ul>
  <li>Reinstalled the VPN client (v5.2.1)</li>
  <li>Switched from Wi-Fi to wired</li>
</ul>
<p>Next: check the idle timeout on the <a href="#">gateway policy</a>.</p>`

/**
 * Rich text editor (tiptap / aieditor) for request descriptions, replies, notes,
 * solutions and knowledge articles. Toolbar with formatting, links, images,
 * tables and AI tone tools (when the AI licence is on). Registered globally as
 * `FlotoRichEditor` and used in ~80 places.
 *
 * Use `readOnly` to display saved HTML, `minRows` / `maxHeight` to size it, and
 * `affixToolbar` to pin the toolbar while the content scrolls.
 */
const meta = {
  title: 'App Components/Forms/Rich Editor',
  component: FlotoRichEditor,
  argTypes: {
    modelValue: { control: 'text', description: 'HTML content (`v-model`).' },
    placeholder: { control: 'text' },
    minRows: { control: { type: 'number', min: 1 }, description: 'Minimum height in text rows (default 8).' },
    maxHeight: { control: { type: 'number', min: 0, step: 50 }, description: 'Scrolls after this height (px).' },
    readOnly: { control: 'boolean', description: 'Shows the HTML without a toolbar or editing.' },
    disabled: { control: 'boolean' },
    toolbar: { control: 'boolean', description: 'Show the formatting toolbar.' },
    affixToolbar: { control: 'boolean', description: 'Pin the toolbar while scrolling.' },
    enableMention: { control: 'boolean', description: '@mention technicians.' },
    autoFocus: { control: 'boolean' },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: {
    modelValue: '',
    placeholder: 'Describe the issue…',
    minRows: 5,
    maxHeight: undefined,
    readOnly: false,
    disabled: false,
    toolbar: true,
    affixToolbar: false,
    enableMention: false,
    autoFocus: false,
    'onUpdate:modelValue': fn(),
  },
  render: (args) => ({
    components: { FlotoRichEditor },
    setup: () => ({ args }),
    template: `<div style="max-width:760px"><FlotoRichEditor v-bind="args" /></div>`,
  }),
}
export default meta

export const Default = {}

export const WithContent = { args: { modelValue: CONTENT } }

export const ReadOnly = { args: { modelValue: CONTENT, readOnly: true } }

export const NoToolbar = { args: { toolbar: false, minRows: 3, placeholder: 'Add a note…' } }

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoRichEditor')
