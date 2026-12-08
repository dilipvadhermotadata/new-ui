import { ref } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import FlotoConfirmModal from '@components/_base-confirm-modal.vue'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * Centered Yes/No modal for destructive or irreversible actions that deserve a
 * full stop (bulk delete, restore a workflow version, archive). Control it with
 * `v-model` (or `:open`). For a single-row delete next to the item, prefer the
 * lighter popconfirm in `FlotoDeleteBtn`.
 */
const meta = {
  title: 'App Components/Feedback & Loading/Confirm Modal',
  component: FlotoConfirmModal,
  argTypes: {
    modelValue: { control: 'boolean', description: 'Visibility (`v-model`)' },
    processing: { control: 'boolean', description: 'Spinner on Yes and hides No while the action runs' },
    noIconShadow: { control: 'boolean' },
    icon: { control: false, description: 'Left icon column', table: { category: 'Slots' } },
    message: { control: false, description: 'Message column', table: { category: 'Slots' } },
    actions: { control: false, description: 'Replaces the footer; receives `{ success, cancel, processing }`', table: { category: 'Slots' } },
    trigger: { control: false, description: 'Optional trigger; receives `{ open }`', table: { category: 'Slots' } },
    onConfirm: { action: 'confirm', table: { category: 'Events' } },
    onCancel: { action: 'cancel', table: { category: 'Events' } },
    onHide: { action: 'hide', table: { category: 'Events' } },
    'onUpdate:modelValue': { action: 'update:modelValue', table: { category: 'Events' } },
  },
  args: { modelValue: false, processing: false, noIconShadow: false, onConfirm: fn(), onCancel: fn() },
  render: (args) => ({
    components: { FlotoConfirmModal },
    setup() {
      const open = ref(args.modelValue)
      return { args, open }
    },
    template: `
      <div>
        <MButton variant="error" @click="open = true">Delete 3 requests</MButton>
        <FlotoConfirmModal v-bind="args" v-model="open">
          <template #icon><MIcon name="trash-alt" class="w-full text-secondary-red" size="2x" /></template>
          <template #message>Are you sure you want to delete 3 requests? This cannot be undone.</template>
        </FlotoConfirmModal>
      </div>`,
  }),
}
export default meta

export const Playground = {}

/** Opened on load. */
export const Open = { args: { modelValue: true } }

/** `processing` shows a loading Yes button and hides No. */
export const Processing = { args: { modelValue: true, processing: true } }

/** Non-destructive confirmation (restore a workflow version). */
export const Restore = {
  render: () => ({
    components: { FlotoConfirmModal },
    setup: () => ({ open: ref(true) }),
    template: `
      <FlotoConfirmModal v-model="open">
        <template #icon><MIcon name="undo-alt" class="w-full text-primary" size="2x" /></template>
        <template #message>Restore workflow “Auto-assign P1 incidents” to version 4? The current draft will be replaced.</template>
      </FlotoConfirmModal>`,
  }),
}

/** `#actions` slot replaces the default Yes/No footer. */
export const CustomActions = {
  name: 'Custom actions',
  render: () => ({
    components: { FlotoConfirmModal },
    setup: () => ({ open: ref(true) }),
    template: `
      <FlotoConfirmModal v-model="open">
        <template #icon><MIcon name="archive" class="w-full text-secondary-orange" size="2x" /></template>
        <template #message>Archive technician Daniel Brooks? Open tickets stay assigned.</template>
        <template #actions="{ cancel }">
          <MButton variant="default" class="mx-1" @click="open = false">Keep active</MButton>
          <MButton @click="open = false">Archive</MButton>
        </template>
      </FlotoConfirmModal>`,
  }),
}

/** Open → Yes emits `confirm` and closes. */
export const ConfirmFlow = {
  name: 'Confirm flow',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: /Delete 3 requests/ }))
    const body = within(document.body)
    await waitFor(() => expect(body.getByText(/cannot be undone/)).toBeVisible())
    await userEvent.click(document.getElementById('yes-btn'))
    await waitFor(() => expect(args.onConfirm).toHaveBeenCalled())
    await waitFor(() => expect(body.queryByText(/cannot be undone/)).not.toBeVisible())
  },
}

/** Open → No emits `cancel`. */
export const CancelFlow = {
  name: 'Cancel flow',
  play: async ({ canvasElement, args }) => {
    const canvas = within(canvasElement)
    await userEvent.click(canvas.getByRole('button', { name: /Delete 3 requests/ }))
    await waitFor(() => expect(document.getElementById('no-btn')).toBeVisible())
    await userEvent.click(document.getElementById('no-btn'))
    await waitFor(() => expect(args.onCancel).toHaveBeenCalled())
    expect(args.onConfirm).not.toHaveBeenCalled()
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoConfirmModal', {
  only: ['danger', 'noIconShadow', 'preventAutoCloseOnConfirm', 'processing'],
  intro: 'Each sample shows the confirm trigger; click one to compare. Grey chip = uses in the product code, red = never used.',
})
