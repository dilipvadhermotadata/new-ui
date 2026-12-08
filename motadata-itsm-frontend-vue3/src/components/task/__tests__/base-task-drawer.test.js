import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

// Mock all dependencies
vi.mock('@/modules/ticket/ticket-api', () => ({
  getTaskResourceDetailApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('../task.vue', () => ({
  default: {
    name: 'Task',
    template: '<div />',
    props: [
      'task',
      'allowEdit',
      'disabled',
      'allowTaskHeader',
      'allowDelete',
      'isInActiveTask',
      'layout',
    ],
  },
}))
vi.mock('../api', () => ({
  getTaskApi: vi.fn().mockResolvedValue({ id: 1, name: 'Test Task' }),
  getWorklogTotalTimeApi: vi
    .fn()
    .mockResolvedValue({ worklogTotalTime: '2h', estimatedTime: '4h', remainingTime: '2h' }),
}))
vi.mock('@/components/conversation/v2/conversation-container-v2.vue', () => ({
  default: { name: 'ConversationContainerV2', template: '<div />' },
}))
vi.mock('@/components/worklog/worklog-container.vue', () => ({
  default: { name: 'WorkLogContainer', template: '<div />' },
}))
vi.mock('@/components/check-list/check-list-container.vue', () => ({
  default: { name: 'CheckListContainer', template: '<div />' },
}))
vi.mock('@/components/resource/resource-list-title-with-status.vue', () => ({
  default: { name: 'ResourceListTitleWithStatus', template: '<div />' },
}))
vi.mock('@/components/additional-information/additional-info-expandable.vue', () => ({
  default: { name: 'AdditionalInfoWithExpand', template: '<div />' },
}))
vi.mock('@/components/audit/audit-container.vue', () => ({
  default: { name: 'AuditContainer', template: '<div />' },
}))
vi.mock('@/editor/rich-editor.vue', () => ({
  default: { name: 'FlotoRichEditor', template: '<div />' },
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: vi.fn(() => ({
    isPortalLogin: { value: false },
    user: { value: { id: 1 } },
  })),
}))
vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: vi.fn(() => ({
    getWorklogAccess: vi.fn(() => ''),
  })),
}))
vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: vi.fn(() => ({
    taskStatus: { value: [] },
  })),
  useStatusMethods: vi.fn(() => ({
    findTaskStatus: vi.fn((name) => ({ id: name === 'open' ? 1 : 2 })),
  })),
}))
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: vi.fn(() => ({
    getPortalFields: vi.fn(() => []),
  })),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({
    allowUserToDeleteTasks: { value: true },
    allowUserToReopenClosedTasks: { value: true },
  })),
}))
vi.mock('@/composables/useTaskPermission', () => ({
  useTaskPermissions: vi.fn(() => ({
    canUpdateTask: vi.fn(() => true),
    canReopenTask: vi.fn(() => true),
    canArchiveTask: vi.fn(() => true),
  })),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({
    getModuleRoute: vi.fn(() => '/test-route'),
  })),
}))
vi.mock('@/constants', () => ({
  default: {
    TASK: 'task',
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    PROJECT: 'project',
    SERVICE_CATALOG: 'service_catalog',
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CMDB: 'cmdb',
  },
}))
vi.mock('@/filters/datetime', () => ({ default: vi.fn(() => '2024-01-01') }))
vi.mock('@/filters/timeago', () => ({ default: vi.fn(() => '1 day ago') }))
vi.mock('@/modules/support-portal/helpers/field-access', () => ({
  getFieldByRequesterAccess: vi.fn(() => []),
}))

import BaseTaskDrawer from '../_base-task-drawer.vue'

describe('FlotoTaskDrawer', () => {
  let wrapper

  const factory = (props = {}) => {
    return shallowMount(BaseTaskDrawer, {
      props: {
        ...props,
      },
    })
  }

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  // ── Rendering ──
  describe('rendering', () => {
    it('renders without errors', () => {
      wrapper = factory()
      expect(wrapper.exists()).toBe(true)
    })

    it('has component name BaseTaskDrawer', () => {
      wrapper = factory()
      expect(wrapper.vm.$options.name).toBe('FlotoTaskDrawer')
    })
  })

  // ── Props defaults ──
  describe('props defaults', () => {
    it('disabled defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('disabled')).toBe(false)
    })

    it('detailsDisabled defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('detailsDisabled')).toBe(false)
    })

    it('hideConversation defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('hideConversation')).toBe(false)
    })

    it('hideWork defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('hideWork')).toBe(false)
    })

    it('open defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('open')).toBe(false)
    })

    it('isResourceArchived defaults to false', () => {
      wrapper = factory()
      expect(wrapper.props('isResourceArchived')).toBe(false)
    })

    it('defaultTask defaults to undefined', () => {
      wrapper = factory()
      expect(wrapper.props('defaultTask')).toBeUndefined()
    })

    it('taskId defaults to undefined', () => {
      wrapper = factory()
      expect(wrapper.props('taskId')).toBeUndefined()
    })

    it('parentId defaults to undefined', () => {
      wrapper = factory()
      expect(wrapper.props('parentId')).toBeUndefined()
    })

    it('moduleName defaults to undefined', () => {
      wrapper = factory()
      expect(wrapper.props('moduleName')).toBeUndefined()
    })
  })

  // ── State ──
  describe('state', () => {
    it('drawerOpen initialized from props.open', () => {
      wrapper = factory({ open: false })
      expect(wrapper.vm.drawerOpen).toBe(false)
    })

    it('activeTabKey defaults to details', () => {
      wrapper = factory()
      expect(wrapper.vm.activeTabKey).toBe('details')
    })

    it('task initialized from defaultTask', () => {
      wrapper = factory({ defaultTask: { id: 5, name: 'My Task' } })
      expect(wrapper.vm.task.id).toBe(5)
      expect(wrapper.vm.task.name).toBe('My Task')
    })

    it('task initialized as empty object when no defaultTask', () => {
      wrapper = factory()
      expect(wrapper.vm.task).toEqual({})
    })
  })

  // ── allowTaskDeleteAction ──
  describe('allowTaskDeleteAction', () => {
    it('returns true when enabled and not disabled', () => {
      wrapper = factory({ defaultTask: { id: 1, moduleName: 'request' } })
      expect(wrapper.vm.allowTaskDeleteAction).toBe(true)
    })

    it('returns false when disabled', () => {
      wrapper = factory({ disabled: true, defaultTask: { id: 1, moduleName: 'request' } })
      expect(wrapper.vm.allowTaskDeleteAction).toBe(false)
    })

    it('returns false when moduleName is project', () => {
      wrapper = factory({ defaultTask: { id: 1, moduleName: 'project' } })
      expect(wrapper.vm.allowTaskDeleteAction).toBe(false)
    })

    it('returns false when detailsDisabled', () => {
      wrapper = factory({ detailsDisabled: true, defaultTask: { id: 1, moduleName: 'request' } })
      expect(wrapper.vm.allowTaskDeleteAction).toBe(false)
    })
  })

  // ── allowAuditContainer ──
  describe('allowAuditContainer', () => {
    it('returns true by default', () => {
      wrapper = factory()
      expect(wrapper.vm.allowAuditContainer).toBe(true)
    })
  })

  // ── resourceLink ──
  describe('resourceLink', () => {
    it('returns route for request moduleName', () => {
      wrapper = factory({
        moduleName: 'request',
        defaultTask: { id: 1, parentId: 10, moduleName: 'request' },
      })
      expect(wrapper.vm.resourceLink).toBe('/test-route')
    })

    it('returns undefined for unsupported moduleName', () => {
      wrapper = factory({
        moduleName: 'custom',
        defaultTask: { id: 1, moduleName: 'custom' },
      })
      expect(wrapper.vm.resourceLink).toBeUndefined()
    })

    it.each(['cmdb', 'asset_hardware', 'asset_non_it', 'asset_consumable'])(
      'returns a route for asset/CI parent %s (TFS-42626)',
      (moduleName) => {
        wrapper = factory({
          moduleName,
          defaultTask: { id: 1, parentId: 10, moduleName },
        })
        expect(wrapper.vm.resourceLink).toBe('/test-route')
      }
    )

    it('returns undefined when parentId is missing (guard)', () => {
      wrapper = factory({
        moduleName: 'request',
        defaultTask: { id: 1, moduleName: 'request' },
      })
      expect(wrapper.vm.resourceLink).toBeUndefined()
    })
  })

  // ── isDisabledUserToReopenClosedTasks ──
  describe('isDisabledUserToReopenClosedTasks', () => {
    it('returns true when disabled', () => {
      wrapper = factory({ disabled: true })
      expect(wrapper.vm.isDisabledUserToReopenClosedTasks).toBe(true)
    })

    it('returns true when detailsDisabled', () => {
      wrapper = factory({ detailsDisabled: true })
      expect(wrapper.vm.isDisabledUserToReopenClosedTasks).toBe(true)
    })
  })

  // ── handleChange ──
  describe('handleChange', () => {
    it('emits update with merged task', () => {
      wrapper = factory({ defaultTask: { id: 1, name: 'Task' } })
      wrapper.vm.handleChange({ name: 'Updated' })
      expect(wrapper.emitted('update')).toBeTruthy()
      expect(wrapper.emitted('update')[0][0]).toEqual(
        expect.objectContaining({ id: 1, name: 'Updated' })
      )
    })
  })

  // ── handleChangeStatus ──
  describe('handleChangeStatus', () => {
    it('emits update with new statusId', () => {
      wrapper = factory({ defaultTask: { id: 1, name: 'Task' } })
      wrapper.vm.handleChangeStatus('open')
      expect(wrapper.emitted('update')).toBeTruthy()
      expect(wrapper.emitted('update')[0][0]).toEqual(expect.objectContaining({ statusId: 1 }))
    })
  })

  // ── defaultTask watcher ──
  describe('defaultTask watcher', () => {
    it('updates task when defaultTask changes', async () => {
      wrapper = factory({ defaultTask: { id: 1, name: 'Original' } })
      await wrapper.setProps({ defaultTask: { id: 2, name: 'Updated' } })
      expect(wrapper.vm.task.id).toBe(2)
      expect(wrapper.vm.task.name).toBe('Updated')
    })
  })

  // ── hide method ──
  describe('hide method', () => {
    it('sets drawerOpen to false', () => {
      wrapper = factory()
      wrapper.vm.drawerOpen = true
      wrapper.vm.hide()
      expect(wrapper.vm.drawerOpen).toBe(false)
    })
  })

  // ── getTask ──
  describe('getTask', () => {
    it('skips API call when task already has id', async () => {
      const { getTaskApi } = await import('../api')
      wrapper = factory({ defaultTask: { id: 1, moduleName: 'request', parentId: null } })
      getTaskApi.mockClear()
      wrapper.vm.getTask()
      expect(getTaskApi).not.toHaveBeenCalled()
    })

    it('calls getTaskApi when task has no id', async () => {
      const { getTaskApi } = await import('../api')
      wrapper = factory({ taskId: 99, parentId: 5, moduleName: 'request' })
      getTaskApi.mockClear()
      getTaskApi.mockResolvedValueOnce({ id: 99, moduleName: 'request' })
      wrapper.vm.getTask()
      expect(getTaskApi).toHaveBeenCalledWith('request', 5, 99)
    })

    it('triggers worklog total time fetch for PROJECT module', async () => {
      const { getWorklogTotalTimeApi } = await import('../api')
      wrapper = factory({ defaultTask: { id: 1, moduleName: 'project' } })
      getWorklogTotalTimeApi.mockClear()
      wrapper.vm.getTask()
      expect(getWorklogTotalTimeApi).toHaveBeenCalled()
    })
  })

  // ── getRelatedResource ──
  describe('getRelatedResource', () => {
    it('fetches related resource when parentId set and not archived/service_catalog', async () => {
      const { getTaskResourceDetailApi } = await import('@/modules/ticket/ticket-api')
      wrapper = factory({
        defaultTask: { id: 1, parentId: 5, moduleName: 'request' },
      })
      getTaskResourceDetailApi.mockClear()
      wrapper.vm.getRelatedResource()
      expect(getTaskResourceDetailApi).toHaveBeenCalledWith('request', 5)
    })

    it('skips fetch when parentId missing', async () => {
      const { getTaskResourceDetailApi } = await import('@/modules/ticket/ticket-api')
      wrapper = factory({ defaultTask: { id: 1, moduleName: 'request' } })
      getTaskResourceDetailApi.mockClear()
      wrapper.vm.getRelatedResource()
      expect(getTaskResourceDetailApi).not.toHaveBeenCalled()
    })

    it('skips fetch when module is service_catalog', async () => {
      const { getTaskResourceDetailApi } = await import('@/modules/ticket/ticket-api')
      wrapper = factory({
        defaultTask: { id: 1, parentId: 5, moduleName: 'service_catalog' },
      })
      getTaskResourceDetailApi.mockClear()
      wrapper.vm.getRelatedResource()
      expect(getTaskResourceDetailApi).not.toHaveBeenCalled()
    })

    it('skips fetch when isResourceArchived is true', async () => {
      const { getTaskResourceDetailApi } = await import('@/modules/ticket/ticket-api')
      wrapper = factory({
        defaultTask: { id: 1, parentId: 5, moduleName: 'request' },
        isResourceArchived: true,
      })
      getTaskResourceDetailApi.mockClear()
      wrapper.vm.getRelatedResource()
      expect(getTaskResourceDetailApi).not.toHaveBeenCalled()
    })
  })

  // ── getWorklogTotalTime ──
  describe('getWorklogTotalTime', () => {
    it('populates worklog/estimated/remaining state from API', async () => {
      const { getWorklogTotalTimeApi } = await import('../api')
      getWorklogTotalTimeApi.mockResolvedValueOnce({
        worklogTotalTime: '5h',
        estimatedTime: '8h',
        remainingTime: '3h',
      })
      wrapper = factory({ defaultTask: { id: 1, moduleName: 'project' } })
      await wrapper.vm.getWorklogTotalTime()
      expect(wrapper.vm.worklogTotalTime).toBe('5h')
      expect(wrapper.vm.estimatedTime).toBe('8h')
      expect(wrapper.vm.remainingTime).toBe('3h')
    })
  })

  // ── hasFieldViewPermission ──
  describe('hasFieldViewPermission', () => {
    it('returns true when not portal login', () => {
      wrapper = factory()
      expect(wrapper.vm.hasFieldViewPermission('description')).toBe(true)
    })
  })

  // ── taskFindStatus ──
  describe('taskFindStatus', () => {
    it('delegates to statusMethods.findTaskStatus', () => {
      wrapper = factory()
      const result = wrapper.vm.taskFindStatus('closed')
      expect(result).toEqual({ id: 2 })
    })
  })

  // ── allowTaskDeleteAction false branch ──
  describe('allowTaskDeleteAction extra', () => {
    it('returns false when allowUserToDeleteTasks is false', async () => {
      const prefHelpers = await import('@/state/preference/helpers')
      prefHelpers.usePreferenceComputed.mockReturnValue({
        allowUserToDeleteTasks: { value: false },
        allowUserToReopenClosedTasks: { value: true },
      })
      wrapper = factory({ defaultTask: { id: 1, moduleName: 'request' } })
      expect(wrapper.vm.allowTaskDeleteAction).toBe(false)
      // Restore default for subsequent tests
      prefHelpers.usePreferenceComputed.mockReturnValue({
        allowUserToDeleteTasks: { value: true },
        allowUserToReopenClosedTasks: { value: true },
      })
    })
  })

  // ── handleChange ──
  describe('handleChange extras', () => {
    it('preserves all original task fields', () => {
      wrapper = factory({
        defaultTask: { id: 1, name: 'T', subject: 'S', statusId: 5 },
      })
      wrapper.vm.handleChange({ subject: 'New' })
      const emitted = wrapper.emitted('update')[0][0]
      expect(emitted).toMatchObject({ id: 1, name: 'T', subject: 'New', statusId: 5 })
    })
  })

  // ── taskListeners ──
  describe('taskListeners', () => {
    it('returns empty object', () => {
      wrapper = factory()
      expect(wrapper.vm.taskListeners).toEqual({})
    })
  })

  // ── Checklist tab visibility (support #71777) ──
  describe('checklist tab visibility', () => {
    const hasChecklistTab = (w) => w.findComponent({ name: 'CheckListContainer' }).exists()

    it.each(['project', 'request', 'change', 'problem', 'release', 'service_catalog', 'task'])(
      'renders the Checklist tab for "%s" task',
      (moduleName) => {
        wrapper = factory({ defaultTask: { id: 1, moduleName } })
        expect(hasChecklistTab(wrapper)).toBe(true)
      }
    )

    it('renders the Checklist tab for a standalone task (no parent moduleName)', () => {
      wrapper = factory({ defaultTask: { id: 1 } })
      expect(hasChecklistTab(wrapper)).toBe(true)
    })

    it('does NOT render the Checklist tab for an unsupported module', () => {
      wrapper = factory({ defaultTask: { id: 1, moduleName: 'asset' } })
      expect(hasChecklistTab(wrapper)).toBe(false)
    })
  })
  // The tab strip is full-bleed and every pane scrolls inside the drawer, so
  // the body is unpadded and the list tabs let their containers own the scroll.
  describe('drawer body and tabs', () => {
    beforeEach(() => {
      wrapper = factory({ defaultTask: { id: 1, moduleName: 'request' } })
    })

    it('turns the drawer body inset off', () => {
      expect(wrapper.find('.stub-FlotoDrawer').attributes('padded')).toBe('false')
    })

    it('hosts the V2 comment thread as a compact single-type drawer thread', () => {
      const thread = wrapper.findComponent({ name: 'ConversationContainerV2' })
      expect(thread.exists()).toBe(true)
      expect(thread.attributes('module-name')).toBe('task')
      expect(thread.attributes('allowed-types')).toBe('comment_on_task')
      expect(thread.attributes('compact')).toBeDefined()
      expect(thread.attributes('auto-open-editor')).toBeDefined()
    })

    it('lets the worklog table scroll inside its own container, unpadded', () => {
      const worklog = wrapper.findComponent({ name: 'WorkLogContainer' })
      expect(worklog.attributes('scrollable')).toBeDefined()
      expect(worklog.attributes('use-padding')).toBe('false')
    })

    it('lets the checklist scroll inside its own container', () => {
      expect(
        wrapper.findComponent({ name: 'CheckListContainer' }).attributes('scrollable')
      ).toBeDefined()
    })
  })

  // Opened from a V2 detail, the drawer still shows the classic label + picker
  // row, so it asks the task row for it explicitly.
  describe('task row layout', () => {
    it('asks the task row for the classic layout', () => {
      wrapper = factory({ defaultTask: { id: 1, moduleName: 'request' } })
      expect(wrapper.findComponent({ name: 'Task' }).props('layout')).toBe('classic')
    })
  })
})
