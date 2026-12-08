import { expect, fn, userEvent, within, waitFor } from 'storybook/test'
import FlotoTaskDrawer from '@components/task/_base-task-drawer.vue'
import { transformTask } from '@/data/task'
import { SERVER_TASK, PARENT_REQUEST, taskDrawerRoutes } from '@sb/fixtures/overlays.js'
import { autoVariants } from '../../_shared/AutoVariants'

/**
 * `FlotoTaskDrawer` opens a task in a 70% drawer: Details (fields, parent
 * ticket, description), Comments, Work Log, Checklist and Audit Trail tabs,
 * with Reopen / Delete / Cancel actions. Give it a `default-task` (already
 * loaded row — My Tasks list) or `task-id` + `parent-id` + `module-name` to
 * fetch `GET /<module>/<parentId>/task/<taskId>` when it opens. Open it from
 * the `trigger` slot (`{ open }`).
 */
const meta = {
  title: 'App Components/Overlays/Task Drawer',
  component: FlotoTaskDrawer,
  parameters: { mockApi: taskDrawerRoutes() },
  argTypes: {
    defaultTask: { control: 'object', description: 'Pre-loaded (UI-shaped) task; skips the task fetch.' },
    taskId: { control: 'number', description: 'Task to fetch on open.' },
    parentId: { control: 'number', description: 'Parent ticket id (for the fetch URL).' },
    moduleName: { control: 'select', options: ['request', 'problem', 'change', 'release', 'project'] },
    disabled: { control: 'boolean', description: 'Read-only everything.' },
    detailsDisabled: { control: 'boolean', description: 'Read-only details tab only.' },
    hideConversation: { control: 'boolean', description: 'Hide the Comments tab.' },
    hideWork: { control: 'boolean', description: 'Hide the Work Log tab.' },
    isResourceArchived: { control: 'boolean', description: 'Skip loading the parent ticket.' },
    open: { control: 'boolean', description: 'Initial open state.' },
    onUpdate: { action: 'update', table: { category: 'Events' }, description: 'Task change `{ ...task, ...change }`.' },
    onRemove: { action: 'remove', table: { category: 'Events' } },
    onClose: { action: 'close', table: { category: 'Events' } },
    trigger: { control: false, table: { category: 'Slots' }, description: '`{ open }`' },
    actions: { control: false, table: { category: 'Slots' }, description: 'Footer actions `{ hide }`.' },
  },
  args: {
    taskId: SERVER_TASK.id,
    parentId: PARENT_REQUEST.id,
    moduleName: 'request',
    onUpdate: fn(),
    onRemove: fn(),
    onClose: fn(),
  },
  render: (args) => ({
    setup: () => ({ args }),
    template: `<FlotoTaskDrawer v-bind="args">
      <template #trigger="{ open }">
        <MButton id="open-task-btn" @click="open"><MIcon name="tasks" class="mr-1" />Open TASK-77</MButton>
      </template>
    </FlotoTaskDrawer>`,
  }),
}
export default meta

const openTask = async (canvasElement) => {
  await userEvent.click(within(canvasElement).getByRole('button', { name: /Open TASK-77/ }))
  return waitFor(
    () => {
      const el = document.querySelector('.ant-drawer-open .ant-drawer-content')
      expect(el).toBeTruthy()
      expect(within(el).getByText(SERVER_TASK.subject)).toBeVisible()
      return el
    },
    { timeout: 5000 }
  )
}

export const Playground = {}

/** Click the trigger → task fetched from `/request/<id>/task/77` → drawer shows it. */
export const OpenAndLoad = {
  play: async ({ canvasElement }) => {
    const drawer = await openTask(canvasElement)
    await waitFor(() => expect(within(drawer).getByText('TASK-77')).toBeVisible())
    await expect(window.__sbRequestLog.some((r) => /\/request\/\d+\/task\/77$/.test(r.url))).toBe(true)
  },
}

/** Pre-loaded row (My Tasks list): no task fetch, only the parent ticket lookup. */
export const WithDefaultTask = {
  args: { defaultTask: transformTask(SERVER_TASK), taskId: undefined, parentId: undefined },
  play: async ({ canvasElement }) => {
    await openTask(canvasElement)
    await expect(window.__sbRequestLog.some((r) => /\/request\/\d+\/task\/77$/.test(r.url))).toBe(false)
  },
}

export const ReadOnly = { args: { disabled: true } }
export const WithoutCommentsAndWorklog = { args: { hideConversation: true, hideWork: true } }

/** Switch to the Work Log tab, then close with Cancel → `close`. */
export const TabsAndClose = {
  play: async ({ canvasElement, args }) => {
    const drawer = await openTask(canvasElement)
    const d = within(drawer)
    await userEvent.click(d.getByText('Work Log'))
    await waitFor(() => expect(drawer.querySelector('.ant-tabs-tab-active')?.textContent).toMatch(/Work Log/))
    await userEvent.click(d.getByRole('button', { name: 'Cancel' }))
    await waitFor(() => expect(args.onClose).toHaveBeenCalled())
  },
}

/** Every variant this component offers, with how often the product uses each one. */
export const AllVariants = autoVariants(meta, 'FlotoTaskDrawer')
