import * as V from 'vue'
import { rulesStory } from '../../_proposed/RulesView'
import { allVariants, usage as vsUsage } from '../../_shared/VariantSheet'
import { box, autoOpen, withTrigger } from '../../_shared/variant-helpers'
import { ref } from 'vue'
import { expect, userEvent, within, waitFor } from 'storybook/test'
import { Modal } from 'ant-design-vue'
import { confirm as productConfirm, successToast } from '@ui/services'
import { designMode, markSwitchable } from '../../_proposed/switch/mode'
import { dsConfirm, destroyAllDsConfirm } from '../../_proposed/dsConfirm'

// CODE shows the product's confirm(); CODE SUGGESTED shows our ConfirmDialog, built from
// our Dialog, Text and Button (same options, same Promise).
const confirm = (options, type) => (designMode.value === 'suggested' ? dsConfirm(options, type) : productConfirm(options, type))
const closeAll = () => { Modal.destroyAll(); destroyAllDsConfirm() }

/**
 * `confirm(options, type = 'confirm')` from `@ui/services` opens a centred
 * yes/no dialog and returns a **Promise** — resolves on OK, rejects with
 * `Error('cancelled')` on Cancel. Pass `onOk` / `onCancel` instead to use
 * callbacks (then it resolves immediately with the modal instance). Options:
 * `title` ("Are you sure?"), `message`, `okText` ("Yes"), `okType` ("danger"),
 * `cancelText` ("No"), `okButtonProps`, `cancelButtonProps`, `centered`.
 * `type` can be `confirm`, `info`, `success`, `warning` or `error`.
 *
 * In components it is also `this.$confirm`. For a lightweight inline question
 * next to a button use `MConfirmBtn`; for a custom form use `MModal`.
 */
const meta = {
  title: 'Components/Confirm Dialog',
  parameters: { layout: 'padded' },
  argTypes: {
    title: { control: 'text' },
    message: { control: 'text' },
    okText: { control: 'text' },
    cancelText: { control: 'text' },
    okType: { control: 'inline-radio', options: ['danger', 'primary', 'default'] },
    type: { control: 'inline-radio', options: ['confirm', 'info', 'success', 'warning', 'error'], description: 'Second argument.' },
  },
  args: {
    title: 'Delete INC-1042?',
    message: 'The request, its notes and 2 attachments will be permanently deleted.',
    okText: 'Delete',
    cancelText: 'Cancel',
    okType: 'danger',
    type: 'confirm',
  },
  loaders: [
    async () => {
      closeAll()
      markSwitchable()
      return {}
    },
  ],
  render: (args) => ({
    setup() {
      const result = ref('')
      const ask = () => {
        const { type, ...options } = args
        result.value = ''
        confirm(options, type)
          .then(() => {
            result.value = 'Confirmed — request deleted'
            successToast('INC-1042 deleted')
          })
          .catch(() => (result.value = 'Cancelled — nothing changed'))
      }
      return { ask, result }
    },
    template: `
      <div class="sb-row">
        <MButton variant="error" @click="ask">Delete Request</MButton>
        <span v-if="result" data-testid="result">{{ result }}</span>
      </div>`,
  }),
}
export default meta

export const Playground = {}

const openDialog = async (canvasElement, name = 'Delete Request') => {
  await userEvent.click(within(canvasElement).getByRole('button', { name }))
  // product: role=dialog · our ConfirmDialog: role=alertdialog (a yes/no question)
  await waitFor(() => expect(within(document.body).queryByRole('dialog') || within(document.body).getByRole('alertdialog')).toBeVisible())
}

/** The dialog open, for the screenshot. */
export const Opened = {
  play: async ({ canvasElement }) => {
    await openDialog(canvasElement)
    await waitFor(() => expect(within(document.body).getByText('Delete INC-1042?')).toBeVisible())
  },
}

/** OK resolves the promise: the caller deletes and shows a toast. */
export const ConfirmResolves = {
  play: async ({ canvasElement }) => {
    await openDialog(canvasElement)
    const body = within(document.body)
    await userEvent.click(body.getByRole('button', { name: 'Delete' }))
    await waitFor(() => expect(within(canvasElement).getByTestId('result')).toHaveTextContent('Confirmed'))
    await waitFor(() => expect(body.getByText('INC-1042 deleted')).toBeVisible())
  },
}

/** Cancel rejects the promise: nothing changes. */
export const CancelRejects = {
  play: async ({ canvasElement }) => {
    await openDialog(canvasElement)
    await userEvent.click(within(document.body).getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(within(canvasElement).getByTestId('result')).toHaveTextContent('Cancelled'))
  },
}

/** Default texts: "Are you sure?", Yes / No. */
export const Defaults = {
  args: { title: undefined, message: undefined, okText: undefined, cancelText: undefined, okType: undefined },
  render: () => ({
    setup: () => ({ ask: () => confirm({}).catch(() => {}) }),
    template: `<MButton variant="default" @click="ask">Discard draft</MButton>`,
  }),
  play: async ({ canvasElement }) => {
    await openDialog(canvasElement, 'Discard draft')
    const body = within(document.body)
    await waitFor(() => expect(body.getByText('Are you sure?')).toBeVisible())
    await waitFor(() => expect(body.getByRole('button', { name: 'Yes' })).toBeVisible())
    await waitFor(() => expect(body.getByRole('button', { name: 'No' })).toBeVisible())
  },
}

/** Non-danger confirm with a primary OK button. */
export const PrimaryAction = {
  args: {
    title: 'Close 12 resolved requests?',
    message: 'Requesters will receive a closure email and can no longer reopen these requests.',
    okText: 'Close Requests',
    okType: 'primary',
  },
  play: async ({ canvasElement }) => openDialog(canvasElement),
}

/** `type: 'warning'` — single-button information dialog. */
export const WarningType = {
  args: {
    type: 'warning',
    title: 'License limit reached',
    message: 'All 50 technician licenses are in use. Deactivate a technician or buy more licenses.',
    okText: 'OK',
  },
  play: async ({ canvasElement }) => openDialog(canvasElement),
}

/** Callback style: `onOk` / `onCancel` instead of the promise. */
export const Callbacks = {
  render: () => ({
    setup() {
      const log = ref('')
      const ask = () =>
        confirm({
          title: 'Remove Priya Nair from watchers?',
          okText: 'Remove',
          onOk: () => (log.value = 'onOk called'),
          onCancel: () => (log.value = 'onCancel called'),
        })
      return { ask, log }
    },
    template: `<div class="sb-row"><MButton variant="default" @click="ask">Remove watcher</MButton><span data-testid="log">{{ log }}</span></div>`,
  }),
  play: async ({ canvasElement }) => {
    await openDialog(canvasElement, 'Remove watcher')
    await userEvent.click(within(document.body).getByRole('button', { name: 'Remove' }))
    await waitFor(() => expect(within(canvasElement).getByTestId('log')).toHaveTextContent('onOk called'))
  },
}

const vsAsk = (type, okType = 'danger') => () => {
  closeAll()
  confirm({ title: `confirm(…, '${type}')`, message: `okType: ${okType}`, okType }, type).catch(() => {})
}

/** The confirm() service: one button per dialog type. */
export const Rules = rulesStory('ConfirmDialog')

export const AllVariants = allVariants({
  component: 'MButton',
  name: 'confirm()',
  intro: 'confirm() from @ui/services is never called in the product. Confirmation uses FlotoConfirmModal (157 files) instead. Click a button to open that dialog type.',
  sections: [
    {
      title: 'type (2nd argument)',
      items: ['confirm', 'info', 'success', 'warning', 'error'].map((t) => ({
        label: t,
        props: { variant: 'default', onClick: vsAsk(t) },
        slot: `Open ${t}`,
        count: 0,
      })),
    },
    {
      title: 'okType',
      items: ['danger', 'primary', 'default'].map((t) => ({
        label: t,
        props: { variant: 'default', onClick: vsAsk('confirm', t) },
        slot: `okType ${t}`,
        count: 0,
      })),
    },
  ],
})
