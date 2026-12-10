import * as V from 'vue'
import { allVariants, usage as vsUsage } from '../../_shared/VariantSheet'
import { box, autoOpen, withTrigger } from '../../_shared/variant-helpers'
import { ref, computed } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import MModal from '@ui/components/Modal/Modal.vue'

/**
 * A dialog over the page for a focused task or decision that must be finished
 * before going back (edit a field, add a note, confirm a merge). Control it with
 * `:open` (or `v-model:visible`), or let it manage itself through the `#trigger`
 * slot (`{ open, close, toggle }`). The title and footer are **slots only**.
 * The mask never closes it (`maskClosable` is fixed to `false`) and content is
 * destroyed on close. For a yes/no question use the `confirm()` service; for
 * long forms or side context use `MDrawer`.
 */
const meta = {
  title: 'Components/Modal',
  component: MModal,
  argTypes: {
    open: { control: 'boolean', description: 'Controlled visibility.' },
    visible: { control: false, description: '`v-model:visible` — takes precedence over `open`.' },
    defaultOpen: { control: 'boolean', description: 'Uncontrolled: open on mount.' },
    width: { control: 'number', description: 'Dialog width in px (Ant default 520).' },
    centered: { control: 'boolean' },
    closable: { control: 'boolean', description: 'Show the × in the header (default **false**).' },
    confirmLoading: { control: 'boolean', description: 'Spinner on the default OK button.' },
    preventAutoCloseOnConfirm: { control: 'boolean', description: 'Keep open after OK (close it yourself after saving).' },
    overlayClassName: { control: 'text', description: 'Class on the modal wrapper.' },
    disabled: { control: 'boolean' },
    showDefaultTrigger: { control: 'boolean' },
    onSuccess: { action: 'success', description: 'OK clicked.', table: { category: 'Events' } },
    onCancel: { action: 'cancel', description: 'Cancel / × / Esc.', table: { category: 'Events' } },
    onShow: { action: 'show', table: { category: 'Events' } },
    onHide: { action: 'hide', table: { category: 'Events' } },
    'onUpdate:visible': { action: 'update:visible', table: { category: 'Events' } },
    title: { control: false, table: { category: 'Slots' } },
    footer: { control: false, description: '`{ cancel, success }`. Without it Ant renders Cancel / OK.', table: { category: 'Slots' } },
    trigger: { control: false, description: '`{ open, close, toggle }`', table: { category: 'Slots' } },
  },
  args: {
    width: 520,
    centered: false,
    closable: true,
    confirmLoading: false,
    preventAutoCloseOnConfirm: false,
    onSuccess: fn(),
    onCancel: fn(),
  },
  render: (args) => ({
    components: { MModal },
    setup() {
      const open = ref(false)
      // Read the args live, so changes in Controls apply (a copy made here would not).
      const props = computed(() => { const { onSuccess, onCancel, ...r } = args; return r })
      return { args, props, open }
    },
    template: `
      <div>
        <MButton @click="open = true">Add Note</MButton>
        <MModal v-bind="props" :open="open" @success="args.onSuccess(); open = false" @cancel="args.onCancel(); open = false">
          <template #title><h4 class="m-0">Add note to INC-1042</h4></template>
          <MInput type="textarea" :rows="4" placeholder="Visible to technicians only" />
        </MModal>
      </div>`,
  }),
}
export default meta

export const Playground = {}

const openFirstButton = async (canvasElement, name) => {
  await userEvent.click(within(canvasElement).getByRole('button', { name }))
  await waitFor(() => expect(within(document.body).getByRole('dialog')).toBeVisible())
}

/** Open via the button: dialog with title, body and Ant's default Cancel / OK footer. */
export const Opened = {
  play: async ({ canvasElement }) => {
    await openFirstButton(canvasElement, 'Add Note')
    await waitFor(() => expect(within(document.body).getByText('Add note to INC-1042')).toBeVisible())
  },
}

/** Uncontrolled: the `#trigger` slot receives `open` and the modal manages its own state. */
export const TriggerSlot = {
  render: (args) => ({
    components: { MModal },
    setup: () => ({ args }),
    template: `
      <MModal v-bind="args">
        <template #trigger="{ open }"><MButton variant="default" @click="open">View SLA details</MButton></template>
        <template #title><h4 class="m-0">Resolution SLA — High priority</h4></template>
        <p>Target: resolve within <b>8 business hours</b>.</p>
        <p class="m-0 text-neutral-light">Escalates to the Network team lead at 75% elapsed.</p>
      </MModal>`,
  }),
  play: async ({ canvasElement }) => {
    await openFirstButton(canvasElement, 'View SLA details')
    await waitFor(() => expect(within(document.body).getByText('Resolution SLA — High priority')).toBeVisible())
  },
}

const sizeRender = (width, label) => ({
  render: (args) => ({
    components: { MModal },
    setup: () => ({ args, width, label }),
    template: `
      <MModal v-bind="args" :width="width">
        <template #trigger="{ open }"><MButton @click="open">Open {{ label }}</MButton></template>
        <template #title><h4 class="m-0">{{ label }} — {{ width }}px</h4></template>
        <p class="m-0">Linked assets: LAPTOP-PUN-0231, MON-PUN-0077, DOCK-PUN-0012</p>
      </MModal>`,
  }),
  play: async ({ canvasElement }) => openFirstButton(canvasElement, `Open ${label}`),
})
export const SizeSmall = sizeRender(400, 'Small')
export const SizeLarge = sizeRender(800, 'Large')
export const SizeExtraLarge = sizeRender(1100, 'Extra large')

/** Custom footer through the `#footer` slot (`{ cancel, success }`). */
export const CustomFooter = {
  render: (args) => ({
    components: { MModal },
    setup: () => ({ args }),
    template: `
      <MModal v-bind="args" centered>
        <template #trigger="{ open }"><MButton @click="open">Merge Requests</MButton></template>
        <template #title><h4 class="m-0">Merge 3 requests into INC-1042?</h4></template>
        <p class="m-0">INC-1045 and INC-1049 will be closed and their notes and attachments copied to INC-1042.</p>
        <template #footer="{ cancel, success }">
          <div class="flex justify-between items-center">
            <a class="text-neutral-light">What does merging do?</a>
            <div class="flex gap-2">
              <MButton variant="default" @click="cancel">Cancel</MButton>
              <MButton @click="success">Merge</MButton>
            </div>
          </div>
        </template>
      </MModal>`,
  }),
  play: async ({ canvasElement }) => openFirstButton(canvasElement, 'Merge Requests'),
}

/** No footer at all: pass an empty `#footer` slot. */
export const NoFooter = {
  render: (args) => ({
    components: { MModal },
    setup: () => ({ args }),
    template: `
      <MModal v-bind="args" closable>
        <template #trigger="{ open }"><MButton variant="default" @click="open">Keyboard shortcuts</MButton></template>
        <template #title><h4 class="m-0">Keyboard shortcuts</h4></template>
        <ul class="m-0 pl-4"><li><b>N</b> — new request</li><li><b>/</b> — search</li><li><b>R</b> — reply</li></ul>
        <template #footer><span /></template>
      </MModal>`,
  }),
  play: async ({ canvasElement }) => openFirstButton(canvasElement, 'Keyboard shortcuts'),
}

/**
 * Saving: `preventAutoCloseOnConfirm` keeps the dialog open and `confirmLoading`
 * spins the OK button until the (fake) save finishes.
 */
export const ConfirmLoading = {
  render: (args) => ({
    components: { MModal },
    setup() {
      const open = ref(false)
      const saving = ref(false)
      const save = () => {
        saving.value = true
        setTimeout(() => {
          saving.value = false
          open.value = false
          args.onSuccess()
        }, 1200)
      }
      return { args, open, saving, save }
    },
    template: `
      <div>
        <MButton @click="open = true">Reassign</MButton>
        <MModal :open="open" closable prevent-auto-close-on-confirm :confirm-loading="saving" @success="save" @cancel="open = false">
          <template #title><h4 class="m-0">Reassign INC-1042</h4></template>
          <p class="m-0">Assign to <b>Network Support</b> → <b>Rahul Verma</b></p>
        </MModal>
      </div>`,
  }),
  play: async ({ canvasElement, args }) => {
    await openFirstButton(canvasElement, 'Reassign')
    const body = within(document.body)
    await userEvent.click(body.getByRole('button', { name: /ok/i }))
    await waitFor(() => expect(document.querySelector('.ant-modal .ant-btn-loading')).toBeTruthy())
    await waitFor(() => expect(args.onSuccess).toHaveBeenCalledTimes(1), { timeout: 3000 })
  },
}

/** Without `closable` there is no ×; only the footer buttons close it. */
export const NotClosable = {
  args: { closable: false },
  play: async ({ canvasElement }) => {
    await openFirstButton(canvasElement, 'Add Note')
    await expect(document.querySelector('.ant-modal-close')).toBeNull()
  },
}

/** Open → Cancel: `cancel` fires and the dialog goes away. */
export const OpenAndClose = {
  play: async ({ canvasElement, args }) => {
    await openFirstButton(canvasElement, 'Add Note')
    const body = within(document.body)
    await userEvent.click(body.getByRole('button', { name: /cancel/i }))
    await expect(args.onCancel).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(body.queryByRole('dialog')).toBeNull())
  },
}

/** Open → × close icon. */
export const CloseWithX = {
  play: async ({ canvasElement, args }) => {
    await openFirstButton(canvasElement, 'Add Note')
    await userEvent.click(document.querySelector('.ant-modal-close'))
    await expect(args.onCancel).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(within(document.body).queryByRole('dialog')).toBeNull())
  },
}

const VsModal = withTrigger(MModal, 'Open', 'Modal content')

/** Options and widths, with product usage. Click Open to see each one. */
export const AllVariants = allVariants({
  component: VsModal,
  name: 'MModal',
  intro: 'Click Open on any cell. 27 product modals use 16 different widths. width is typed Number, so "500px"-style strings are not valid. maskClosable is not a prop (the modal always sets it to false), so the 9 product uses do nothing.',
  sections: [
    { prop: 'centered', default: 'false', values: [false, true] },
    { prop: 'closable', default: 'false', values: [false, true] },
    { prop: 'width', hint: 'ant default 520', default: '520', values: [400, 480, 520, 600, 640, 700, 720, 820, 900, 920, 1200] },
    { prop: 'maskClosable', hint: 'not a prop of MModal', values: [] },
    { prop: 'destroyOnClose', hint: 'not a prop: always on', values: [] },
  ],
})
