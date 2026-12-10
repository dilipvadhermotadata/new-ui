import { rulesStory } from '../../_proposed/RulesView'
import { PLAYGROUND_STAGE } from '../../_shared/variant-helpers'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
import MConfirmBtn from '@ui/components/ConfirmBtn/ConfirmBtn.vue'
import { h as hVs, resolveComponent as rcVs } from 'vue'
import { allVariants, usageOf } from '../../_shared/VariantSheet'
import { section, notProps, width, compact } from './_variant-items'

/**
 * A button that asks "Are you sure?" in a small popover before a destructive or
 * irreversible action (delete a ticket, remove a watcher, discard a draft). Emits
 * `confirm` or `cancel`. For a confirmation that needs more explanation, use the
 * `confirm()` dialog service instead (Feedback / Confirm dialog). The product's
 * `FlotoDeleteBtn` wraps this component.
 */
const meta = {
  title: 'Components/ConfirmBtn',
  component: MConfirmBtn,
  argTypes: {
    placement: {
      control: 'select',
      options: ['top', 'topLeft', 'topRight', 'bottom', 'bottomLeft', 'bottomRight', 'left', 'leftTop', 'leftBottom', 'right', 'rightTop', 'rightBottom'],
    },
    okText: { control: 'text' },
    cancelText: { control: 'text' },
    okType: { control: 'inline-radio', options: ['danger', 'primary', 'default'], description: 'Ant button type of the OK button.' },
    overlayStyle: { control: 'object' },
    getPopupContainer: { control: false },
    onConfirm: { action: 'confirm', table: { category: 'Events' } },
    onCancel: { action: 'cancel', table: { category: 'Events' } },
    onShow: { action: 'show', table: { category: 'Events' } },
    onHide: { action: 'hide', table: { category: 'Events' } },
    default: { control: false, description: 'Trigger (default: red **Delete** button).', table: { category: 'Slots' } },
    title: { control: false, description: 'Question (default: "Are you sure?").', table: { category: 'Slots' } },
    icon: { control: false, description: 'Leading icon (default: warning circle).', table: { category: 'Slots' } },
  },
  args: {
    placement: 'rightBottom',
    okText: 'Yes',
    cancelText: 'Cancel',
    okType: 'danger',
    onConfirm: fn(),
    onCancel: fn(),
  },
  render: (args) => ({
    components: { MConfirmBtn },
    // MConfirmBtn copies placement, texts and okType once at mount, so remount it on every change.
    setup: () => ({ args, stage: PLAYGROUND_STAGE, key: () => [args.placement, args.okText, args.cancelText, args.okType, JSON.stringify(args.overlayStyle || {})].join('|') }),
    template: `<div :style="stage"><MConfirmBtn :key="key()" v-bind="args" /></div>`,
  }),
  parameters: { layout: 'padded' },
}
export default meta

export const Playground = {}

const confirmTrigger = () => hVs(rcVs('MButton'), { variant: 'default' }, () => 'Delete')
/** MConfirmBtn options. Only the trigger is shown; the confirm opens on click. */
export const CustomTriggerAndTitle = {
  args: { okText: 'Delete', placement: 'bottomLeft' },
  render: (args) => ({
    components: { MConfirmBtn },
    setup: () => ({ args }),
    template: `
      <div style="padding:8px 8px 160px">
        <MConfirmBtn v-bind="args">
          <template #title>
            <p class="m-0 font-semibold">Delete INC-1042?</p>
            <p class="m-0 text-neutral-light">"VPN disconnects every 10 minutes" will be moved to the archive.</p>
          </template>
          <MButton variant="default"><MIcon name="trash-alt" class="mr-2" />Delete Request</MButton>
        </MConfirmBtn>
      </div>`,
  }),
}

export const IconTrigger = {
  render: (args) => ({
    components: { MConfirmBtn },
    setup: () => ({ args }),
    template: `
      <div class="sb-row" style="padding:8px 8px 140px">
        <span>Watcher: Priya Nair</span>
        <MConfirmBtn v-bind="args" ok-text="Remove">
          <template #title><p class="m-0">Remove this watcher?</p></template>
          <MButton variant="text" shape="circle" aria-label="Remove watcher"><MIcon name="times" /></MButton>
        </MConfirmBtn>
      </div>`,
  }),
}

/** Open the popover and see the question — it stays open for the screenshot. */
export const Open = {
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: /delete/i }))
    await waitFor(() => expect(within(document.body).getByText('Are you sure?')).toBeVisible())
  },
}

/** Confirm flow: open → **Yes** → `confirm` fires and the popover closes. */
export const ConfirmFlow = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: /delete/i }))
    const body = within(document.body)
    await userEvent.click(await body.findByRole('button', { name: 'Yes' }))
    await expect(args.onConfirm).toHaveBeenCalledTimes(1)
    await expect(args.onCancel).not.toHaveBeenCalled()
  },
}

/** Cancel flow: open → **Cancel** → `cancel` fires, nothing is deleted. */
export const CancelFlow = {
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: /delete/i }))
    const body = within(document.body)
    await userEvent.click(await body.findByRole('button', { name: 'Cancel' }))
    await expect(args.onCancel).toHaveBeenCalledTimes(1)
    await expect(args.onConfirm).not.toHaveBeenCalled()
  },
}

// Last story: CODE SUGGESTED rules (stories/_proposed/rules-code-c.js).
export const Rules = rulesStory('ConfirmBtn')

export const AllVariants = allVariants({
  component: MConfirmBtn,
  name: 'MConfirmBtn',
  slot: confirmTrigger,
  sections: [
    section('MConfirmBtn', 'okType', ['danger', 'primary', 'default'], { default: 'danger' }),
    section(
      'MConfirmBtn',
      'placement',
      ['rightBottom', 'top', 'topLeft', 'topRight', 'bottom', 'bottomLeft', 'bottomRight', 'left', 'leftTop', 'leftBottom', 'right', 'rightTop'],
      { default: 'rightBottom', hint: 'where the confirm opens' },
    ),
    section('MConfirmBtn', 'disabled', [false, true], { default: false }),
  ],
})
