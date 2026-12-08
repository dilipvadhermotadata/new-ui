import { ref } from 'vue'
import { fn, expect, userEvent, within, waitFor } from 'storybook/test'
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
  confirm,
} from '@ui/services'
import MAlert from '@ui/components/Alert/Alert.vue'
import '../foundations/foundations.css'

/**
 * Four ways to tell the user something: toast (`message`), notification,
 * confirm dialog and inline alert. All come from `@ui/services` / `MAlert`.
 */
export default {
  title: 'Patterns/Confirmation & Feedback',
  component: MAlert,
  tags: ['!autodocs'],
  parameters: { layout: 'padded', controls: { disable: true } },
  args: { onConfirmed: fn(), onCancelled: fn() },
}

/** Short, transient confirmation of something the user just did. */
export const Toasts = {
  render: () => ({
    setup() {
      const loading = () => {
        loadingToast('Exporting 1,240 requests…', 0)
        setTimeout(() => {
          // antd message: destroy the pending loading toast before the result
          import('ant-design-vue').then(({ message }) => message.destroy())
          successToast('Export ready — requests.xlsx downloaded')
        }, 1500)
      }
      return {
        success: () => successToast('Request INC-1042 updated'),
        error: () => errorToast('Could not save — the request was changed by Kenji Tanaka'),
        warning: () => warningToast('3 of 5 requests could not be closed'),
        info: () => infoToast('Auto-refresh paused while you edit'),
        loading,
      }
    },
    template: `
      <div class="sb-row">
        <MButton variant="default" data-testid="toast-success" @click="success"><MIcon name="check" class="me-1 text-success" />Success</MButton>
        <MButton variant="default" @click="error"><MIcon name="times" class="me-1 text-error" />Error</MButton>
        <MButton variant="default" @click="warning"><MIcon name="exclamation-circle" class="me-1 text-warning" />Warning</MButton>
        <MButton variant="default" @click="info"><MIcon name="info-circle" class="me-1 text-info" />Info</MButton>
        <MButton variant="default" @click="loading">Loading → success</MButton>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByTestId('toast-success'))
    await waitFor(() => expect(within(document.body).getByText('Request INC-1042 updated')).toBeVisible())
  },
}

/** Richer, longer-lived messages with a title and description (top-right). */
export const Notifications = {
  render: () => ({
    setup() {
      return {
        success: () =>
          successNotification({ message: 'Bulk update complete', description: '24 requests were assigned to Network Team.' }),
        error: () =>
          errorNotification({
            message: 'Error',
            description: 'Request could not be created: Category "Network › VPN" is archived.',
            duration: 6,
          }),
        warning: () =>
          warningNotification({ message: 'License limit near', description: '95 of 100 technician seats are in use.' }),
        info: () =>
          infoNotification({ message: 'Scheduled maintenance', description: 'ServiceOps will be read-only on Sunday 02:00–03:00 IST.' }),
      }
    },
    template: `
      <div class="sb-row">
        <MButton variant="default" data-testid="notify-success" @click="success">Success</MButton>
        <MButton variant="default" data-testid="notify-error" @click="error">Error</MButton>
        <MButton variant="default" @click="warning">Warning</MButton>
        <MButton variant="default" @click="info">Info</MButton>
      </div>`,
  }),
  play: async ({ canvasElement }) => {
    await userEvent.click(within(canvasElement).getByTestId('notify-error'))
    await waitFor(() => expect(within(document.body).getByText(/Category "Network › VPN" is archived/)).toBeVisible())
  },
}

/** Ask before destructive or irreversible actions. `confirm()` returns a promise. */
export const Confirm = {
  render: (args) => ({
    setup() {
      const deleted = ref(false)
      const remove = () =>
        confirm({
          title: 'Delete request INC-1042?',
          message: 'The request, its conversation and 2 attachments will be permanently deleted. This cannot be undone.',
          okText: 'Delete',
          cancelText: 'Cancel',
        })
          .then(() => {
            deleted.value = true
            successToast('Request INC-1042 deleted')
            args.onConfirmed()
          })
          .catch(() => args.onCancelled())
      return { remove, deleted, restore: () => (deleted.value = false) }
    },
    template: `
      <div class="fd-card" style="max-width:520px">
        <div v-if="!deleted" class="flex items-center justify-between">
          <div>
            <div class="font-500">INC-1042 · VPN disconnects every hour</div>
            <div class="text-neutral-light" style="font-size:var(--text-caption)">Network Team · High</div>
          </div>
          <MButton variant="error" outline data-testid="delete" @click="remove"><MIcon name="trash-alt" class="me-1" />Delete</MButton>
        </div>
        <div v-else class="flex items-center justify-between text-neutral-light">
          <span>Request deleted.</span>
          <MButton variant="text" size="small" @click="restore">Reset demo</MButton>
        </div>
      </div>`,
  }),
  play: async ({ canvasElement, args }) => {
    await userEvent.click(within(canvasElement).getByTestId('delete'))
    const body = within(document.body)
    await waitFor(() => expect(body.getByText('Delete request INC-1042?')).toBeVisible())
    const ok = [...document.querySelectorAll('.ant-modal-confirm-btns button')].find((b) => b.textContent.trim() === 'Delete')
    await userEvent.click(ok)
    await waitFor(() => expect(args.onConfirmed).toHaveBeenCalled())
    await waitFor(() => expect(within(canvasElement).getByText('Request deleted.')).toBeVisible())
  },
}

/** Persistent, contextual messages that belong to a part of the page. */
export const InlineAlerts = {
  name: 'Inline alerts',
  render: () => ({
    components: { MAlert },
    template: `
      <div class="sb-col" style="max-width:720px">
        <MAlert type="info" :closable="false">
          <template #message>This request is linked to Problem PRB-77</template>
          <template #description>Updates to the problem's workaround are posted here automatically.</template>
        </MAlert>
        <MAlert type="warning">
          <template #message>Resolution SLA breaches in 45 minutes</template>
          <template #description>Escalation to Network Team lead happens on breach.</template>
        </MAlert>
        <MAlert type="error" :closable="false">
          <template #message>Outgoing email server is not reachable</template>
          <template #description>Requesters will not receive replies until smtp.example.com is back. Check Admin → Email.</template>
        </MAlert>
        <MAlert type="success">
          <template #message>Approval received</template>
          <template #description>Daniel Brooks approved this change on 3 Dec 2026.</template>
        </MAlert>
        <MAlert type="warning" banner :closable="false">Banner: you are viewing this request as a requester would see it.</MAlert>
      </div>`,
  }),
}
