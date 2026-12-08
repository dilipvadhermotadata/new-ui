import * as V from 'vue'
import { allVariants, usage as vsUsage } from '../../_shared/VariantSheet'
import { box, autoOpen, withTrigger } from '../../_shared/variant-helpers'
import { expect, userEvent, within, waitFor } from 'storybook/test'
import { message, notification } from 'ant-design-vue'
import {
  successToast,
  errorToast,
  warningToast,
  infoToast,
  loadingToast,
  successNotification,
  errorNotification,
  warningNotification,
  infoNotification,
} from '@ui/services'

/**
 * Transient feedback from the UI library services (`@ui/services`).
 *
 * - **Toast** — `successToast(text, duration = 3, onClose)` etc.: a short line at
 *   the top centre after an action ("Request saved"). `loadingToast` stays until
 *   closed (duration `0`). At most 3 are shown at once.
 * - **Notification** — `successNotification({ message, description, duration = 3,
 *   placement = 'topRight', key })`: a card in the corner for something with
 *   detail (an import finished, a background job failed). Reuse a `key` to update
 *   one notification instead of stacking.
 *
 * Inside components the same functions are available as `this.$toast` /
 * `this.$notification`, or via the product's `useNotifications()` composable.
 * For inline, persistent messages use `MAlert`; for a decision use `confirm()`.
 */
const meta = {
  title: 'Components/Toast & Notification',
  parameters: { layout: 'padded' },
  argTypes: {
    text: { control: 'text', description: 'Toast text / notification message.' },
    description: { control: 'text', description: 'Notification body.' },
    duration: { control: 'number', description: 'Seconds; `0` = until closed.' },
    placement: { control: 'select', options: ['topRight', 'topLeft', 'bottomRight', 'bottomLeft', 'top', 'bottom'] },
  },
  args: {
    text: 'Request INC-1042 updated',
    description: 'Status changed to Resolved and the requester was notified.',
    duration: 3,
    placement: 'topRight',
  },
  // Each story starts clean: no toasts or notifications left from a previous one.
  loaders: [
    async () => {
      message.destroy()
      notification.destroy()
      return {}
    },
  ],
}
export default meta

export const Playground = {
  render: (args) => ({
    setup() {
      const toast = () => successToast(args.text, args.duration)
      const notify = () =>
        successNotification({ message: args.text, description: args.description, duration: args.duration, placement: args.placement })
      return { toast, notify }
    },
    template: `
      <div class="sb-row" style="padding-top:60px">
        <MButton @click="toast">Show toast</MButton>
        <MButton variant="default" @click="notify">Show notification</MButton>
      </div>`,
  }),
}

export const Toasts = {
  render: () => ({
    setup() {
      return {
        success: () => successToast('Request INC-1042 saved'),
        error: () => errorToast('Could not assign technician: group is inactive'),
        warning: () => warningToast('Due date is outside business hours'),
        info: () => infoToast('3 new requests in your queue'),
        loading: () => loadingToast('Exporting 1,240 requests…'),
        clear: () => message.destroy(),
      }
    },
    template: `
      <div class="sb-row" style="padding-top:60px">
        <MButton variant="success" @click="success">Success</MButton>
        <MButton variant="error" @click="error">Error</MButton>
        <MButton variant="default" @click="warning">Warning</MButton>
        <MButton variant="default" @click="info">Info</MButton>
        <MButton variant="default" @click="loading">Loading</MButton>
        <MButton variant="text" @click="clear">Clear all</MButton>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const body = within(document.body)
    await userEvent.click(canvas.getByRole('button', { name: 'Success' }))
    await waitFor(() => expect(body.getByText('Request INC-1042 saved')).toBeVisible())
    await userEvent.click(canvas.getByRole('button', { name: 'Error' }))
    await waitFor(() => expect(body.getByText('Could not assign technician: group is inactive')).toBeVisible())
    await userEvent.click(canvas.getByRole('button', { name: 'Warning' }))
    await waitFor(() => expect(body.getByText('Due date is outside business hours')).toBeVisible())
  },
}

/** Toast text gets `role="alert"` so screen readers announce it. */
export const ToastIsAnnounced = {
  render: () => ({
    setup: () => ({ show: () => infoToast('3 new requests in your queue') }),
    template: `<div style="padding-top:60px"><MButton @click="show">Info toast</MButton></div>`,
  }),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Info toast' }))
    const body = within(document.body)
    await waitFor(() => expect(body.getByRole('alert')).toHaveTextContent('3 new requests in your queue'))
  },
}

/** Loading toast stays (duration 0) until replaced; here it resolves to success. */
export const LoadingThenSuccess = {
  render: () => ({
    setup() {
      const run = () => {
        loadingToast('Exporting 1,240 requests…')
        setTimeout(() => {
          message.destroy()
          successToast('Export ready: requests-2026-12-04.xlsx')
        }, 800)
      }
      return { run }
    },
    template: `<div style="padding-top:60px"><MButton @click="run">Export to Excel</MButton></div>`,
  }),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Export to Excel' }))
    const body = within(document.body)
    await waitFor(() => expect(body.getByText('Exporting 1,240 requests…')).toBeVisible())
    await waitFor(() => expect(body.getByText('Export ready: requests-2026-12-04.xlsx')).toBeVisible(), { timeout: 3000 })
  },
}

export const Notifications = {
  render: () => ({
    setup() {
      return {
        success: () =>
          successNotification({ message: 'Import complete', description: '250 users imported from users.csv. 3 rows were skipped.', duration: 0 }),
        error: () =>
          errorNotification({ message: 'Mail server unreachable', description: 'Could not connect to imap.example.com:993. Incoming email is paused.', duration: 0 }),
        warning: () =>
          warningNotification({ message: 'SLA at risk', description: 'INC-1042 breaches its resolution SLA in 45 minutes.', duration: 0 }),
        info: () =>
          infoNotification({ message: 'Maintenance tonight', description: 'ServiceOps will be read-only from 22:00 to 22:30 IST.', duration: 0 }),
        clear: () => notification.destroy(),
      }
    },
    template: `
      <div class="sb-row">
        <MButton variant="success" @click="success">Success</MButton>
        <MButton variant="error" @click="error">Error</MButton>
        <MButton variant="default" @click="warning">Warning</MButton>
        <MButton variant="default" @click="info">Info</MButton>
        <MButton variant="text" @click="clear">Clear all</MButton>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement)
    const body = within(document.body)
    await userEvent.click(canvas.getByRole('button', { name: 'Success' }))
    await waitFor(() => expect(body.getByText('Import complete')).toBeVisible())
    await waitFor(() => expect(body.getByText(/250 users imported/)).toBeVisible())
    await userEvent.click(canvas.getByRole('button', { name: 'Error' }))
    await waitFor(() => expect(body.getByText('Mail server unreachable')).toBeVisible())
  },
}

/** Same `key` updates the notification in place instead of stacking a second one. */
export const UpdateByKey = {
  render: () => ({
    setup() {
      const run = () => {
        infoNotification({ key: 'sync', message: 'Syncing Active Directory…', description: 'Started by Aarav Shah', duration: 0 })
        setTimeout(
          () => successNotification({ key: 'sync', message: 'Active Directory synced', description: '1,032 users, 48 groups updated', duration: 0 }),
          700,
        )
      }
      return { run }
    },
    template: `<MButton @click="run">Sync now</MButton>`,
  }),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'Sync now' }))
    const body = within(document.body)
    await waitFor(() => expect(body.getByText('Syncing Active Directory…')).toBeVisible())
    await waitFor(() => expect(body.getByText('Active Directory synced')).toBeVisible(), { timeout: 3000 })
    await expect(document.querySelectorAll('.ant-notification-notice').length).toBe(1)
  },
}

export const Placements = {
  render: () => ({
    setup() {
      const show = (placement) =>
        infoNotification({ message: `Placement: ${placement}`, description: 'New comment on INC-1042 from Priya Nair.', placement, duration: 4 })
      return { show, list: ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'] }
    },
    template: `<div class="sb-row"><MButton v-for="p in list" :key="p" variant="default" @click="show(p)">{{ p }}</MButton></div>`,
  }),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByRole('button', { name: 'bottomRight' }))
    await waitFor(() => expect(document.querySelector('.ant-notification-bottomRight')).toBeTruthy())
  },
}

// Call counts from the product code (grep of each function call in
// motadata-itsm-frontend-vue3/src, tests excluded) on 2026-12-05.
const SERVICE_CALLS = {
  successToast: 86, errorToast: 49, warningToast: 0, infoToast: 0, loadingToast: 0,
  successNotification: 28, errorNotification: 118, warningNotification: 0, infoNotification: 1,
}
vsUsage.components['@ui/services'] = { uses: 282, files: 125, props: {} }
const SERVICES = { successToast, errorToast, warningToast, infoToast, loadingToast, successNotification, errorNotification, warningNotification, infoNotification }
const vsFire = (fnName) => () => SERVICES[fnName](`${fnName}() example`)

/** One button per toast and notification type, with product call counts. */
export const AllVariants = allVariants({
  component: 'MButton',
  name: '@ui/services',
  intro: 'Click a button to fire it. Counts are calls in the product code. Warning, info and loading toasts are never used.',
  sections: [
    {
      title: 'Toasts',
      items: ['successToast', 'errorToast', 'warningToast', 'infoToast', 'loadingToast'].map((f) => ({
        label: `${f}()`, props: { variant: 'default', onClick: vsFire(f) }, slot: f.replace('Toast', ''), count: SERVICE_CALLS[f],
      })),
    },
    {
      title: 'Notifications',
      items: ['successNotification', 'errorNotification', 'warningNotification', 'infoNotification'].map((f) => ({
        label: `${f}()`, props: { variant: 'default', onClick: vsFire(f) }, slot: f.replace('Notification', ''), count: SERVICE_CALLS[f],
      })),
    },
  ],
})
