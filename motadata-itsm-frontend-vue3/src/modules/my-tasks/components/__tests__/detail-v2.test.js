import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { ref } from 'vue'

const mockGetMyTaskApi = vi
  .fn()
  .mockResolvedValue({ id: 1, subject: 'Test', statusId: 1, moduleName: 'request' })
const mockGetMyTaskupdateApi = vi.fn().mockResolvedValue({ id: 1, subject: 'Updated' })

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { id: '1' }, query: {}, meta: {}, fullPath: '/my-tasks/1' }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  onBeforeRouteLeave: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k, o) => (o ? `${k}:${JSON.stringify(o)}` : k), tc: (k) => k }),
}))

vi.mock('../../my-tasks-api', () => ({
  getMyTaskApi: (...args) => mockGetMyTaskApi(...args),
  getMyTaskupdateApi: (...args) => mockGetMyTaskupdateApi(...args),
}))

vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({
    taskStatus: ref([{ id: 1, name: 'Open', color: '#00f' }]),
    taskFindStatus: ref((systemName) => {
      const statuses = { closed: { id: 99 }, open: { id: 1 } }
      return statuses[systemName]
    }),
  }),
}))

// Captures the hover-card map each detail registers, so it can be driven with
// a record directly instead of through the open-panels store.
vi.mock('@/composables/usePanelTabInfo', async (importOriginal) => ({
  ...(await importOriginal()),
  usePanelTabInfo: vi.fn(),
}))
import { usePanelTabInfo } from '@/composables/usePanelTabInfo'
const panelMeta = (record) => usePanelTabInfo.mock.calls.at(-1)[2](record).meta
vi.mock('@/state/priority/helpers', () => ({
  usePriorityComputed: () => ({ priorities: ref([{ id: 2, name: 'P1', color: '#f00' }]) }),
}))
vi.mock('@/state/technician/helpers', () => ({
  useTechnicianComputed: () => ({
    technician: ref((id) => (id === 42 ? { id: 42, name: 'Ravi Shah' } : {})),
  }),
}))

const ALL_TASK_FIELDS = ['statusId', 'priorityId', 'technicianId'].map((paramName) => ({
  paramName,
  isSystemField: true,
}))
const mockTaskFields = vi.hoisted(() => ({ value: [] }))
mockTaskFields.value = ALL_TASK_FIELDS
vi.mock('@/state/form/helpers', () => ({
  useFormComputed: () => ({
    taskFields: vi.fn(() => mockTaskFields.value),
    taskForm: ref({ fields: [] }),
    getPortalFields: vi.fn(() => []),
  }),
  useFormMethods: () => ({
    fetchForm: vi.fn().mockResolvedValue(undefined),
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    isPortalLogin: ref(false),
    user: ref({ id: 1 }),
  }),
}))

vi.mock('@/composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({
    canUpdateTask: vi.fn(() => true),
    canReopenTask: vi.fn(() => true),
  }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((mod, action) => ({ name: `${mod}.${action || ''}` })),
  }),
}))

vi.mock('@/modules/support-portal/helpers/field-access', () => ({
  getFieldByRequesterAccess: vi.fn((fields) => fields),
}))

vi.mock('@/constants', () => ({
  default: {
    TASK: 'task',
    PROJECT: 'project',
    REQUEST: 'request',
    CHANGE: 'change',
    PROBLEM: 'problem',
    RELEASE: 'release',
    SERVICE_CATALOG: 'service_catalog',
  },
}))

vi.mock('../detail/detail-v2.vue', () => ({
  default: { name: 'MyTaskDetailV2', template: '<div class="detail-view-stub" />' },
}))

vi.mock('@/components/audit/audit-container.vue', () => ({
  default: { name: 'AuditContainer', template: '<div />' },
}))

vi.mock('@/components/check-list/check-list-container.vue', () => ({
  default: { name: 'CheckListContainer', template: '<div />' },
}))

import Detail from '../detail-v2.vue'

const mountComp = (props = {}) =>
  shallowMount(Detail, {
    props: {
      resourceId: 1,
      moduleName: 'task',
      ...props,
    },
    global: {
      provide: {
        formRulesContext: { fieldRulesState: {}, hasTicketFormRules: false },
      },
    },
  })

describe('Detail V2 (TasksDetailV2)', () => {
  beforeEach(() => {
    mockGetMyTaskApi.mockClear()
    mockGetMyTaskupdateApi.mockClear()
    mockGetMyTaskApi.mockResolvedValue({
      id: 1,
      subject: 'Test',
      statusId: 1,
      moduleName: 'request',
    })
  })

  // Pins the V2 loading skeleton so the page can't slip back to the V1 shape.
  it('asks the content loader for the V2 skeleton', () => {
    const wrapper = mountComp()
    const loader = wrapper.findComponent({ name: 'FlotoContentLoader' })
    expect(loader.attributes('skeleton')).toBe('detail-v2')
    const skeletonProps = loader.vm.$attrs['skeleton-props'] ?? loader.vm.$attrs.skeletonProps
    expect(skeletonProps).toBeUndefined()
  })

  it('renders without error', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('component name is TasksDetailV2', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$options.name).toBe('TasksDetailV2')
  })

  it('calls getMyTaskApi on mount with resourceId', async () => {
    mountComp({ resourceId: 42 })
    await new Promise((r) => setTimeout(r, 10))
    expect(mockGetMyTaskApi).toHaveBeenCalledWith(42)
  })

  it('loading starts as true', () => {
    const wrapper = mountComp()
    // loading is true before the async call resolves
    expect(wrapper.vm.$.setupState.loading).toBe(true)
  })

  it('loading becomes false after task loads', async () => {
    const wrapper = mountComp()
    await new Promise((r) => setTimeout(r, 50))
    expect(wrapper.vm.$.setupState.loading).toBe(false)
  })

  it('task is populated after load', async () => {
    const wrapper = mountComp()
    await new Promise((r) => setTimeout(r, 50))
    expect(wrapper.vm.$.setupState.task.id).toBe(1)
  })

  it('activeTabKey defaults to checklist (first tab, matches the prototype)', () => {
    const wrapper = mountComp()
    expect(wrapper.vm.$.setupState.activeTabKey).toBe('checklist')
  })

  it('update calls getMyTaskupdateApi when change has keys', async () => {
    const wrapper = mountComp()
    await new Promise((r) => setTimeout(r, 50))
    await wrapper.vm.$.setupState.update({ statusId: 2 })
    expect(mockGetMyTaskupdateApi).toHaveBeenCalledWith(expect.objectContaining({ statusId: 2 }))
  })

  it('update does not call api when change is empty', async () => {
    const wrapper = mountComp()
    await new Promise((r) => setTimeout(r, 50))
    await wrapper.vm.$.setupState.update({})
    expect(mockGetMyTaskupdateApi).not.toHaveBeenCalled()
  })

  it('singleFieldRulesStateFn returns empty obj for unknown paramName', async () => {
    const wrapper = mountComp()
    await new Promise((r) => setTimeout(r, 50))
    const result = wrapper.vm.$.setupState.singleFieldRulesStateFn('unknownField')
    expect(result).toEqual({})
  })

  it('allowedTabs is set after task loads', async () => {
    const wrapper = mountComp()
    await new Promise((r) => setTimeout(r, 50))
    expect(wrapper.vm.$.setupState.allowedTabs.length).toBeGreaterThan(0)
  })

  // ── Checklist tab visibility (support #71777) ──
  describe('checklist tab visibility', () => {
    const checklistDisabled = (wrapper) =>
      wrapper.vm.$.setupState.allowedTabs.find((t) => t.id === 'checklist')?.disabled

    it.each(['project', 'request', 'change', 'problem', 'release', 'service_catalog', 'task'])(
      'does not exclude checklist for "%s" task',
      (moduleName) => {
        const wrapper = mountComp()
        expect(wrapper.vm.$.setupState.getExcludedTabs({ moduleName })).not.toContain('checklist')
      }
    )

    it('excludes checklist for an unsupported module', () => {
      const wrapper = mountComp()
      expect(wrapper.vm.$.setupState.getExcludedTabs({ moduleName: 'asset' })).toContain(
        'checklist'
      )
    })

    it('does not exclude checklist for a standalone task (moduleName undefined)', () => {
      const wrapper = mountComp()
      const excluded = wrapper.vm.$.setupState.getExcludedTabs({ moduleName: undefined })
      expect(excluded).not.toContain('checklist')
    })

    it('enables the checklist tab in allowedTabs for a request task', async () => {
      const wrapper = mountComp()
      await new Promise((r) => setTimeout(r, 50))
      // default loaded task is moduleName: 'request'
      expect(checklistDisabled(wrapper)).toBe(false)
    })

    it('falls back to the first enabled tab when checklist is excluded', async () => {
      mockGetMyTaskApi.mockResolvedValueOnce({
        id: 1,
        subject: 'T',
        statusId: 1,
        moduleName: 'asset',
      })
      const wrapper = mountComp()
      await new Promise((r) => setTimeout(r, 50))
      expect(checklistDisabled(wrapper)).toBe(true)
      expect(wrapper.vm.$.setupState.activeTabKey).toBe('comment')
    })
  })
})

describe('Detail V2 — split-view tab meta', () => {
  it('publishes status, priority and assignee the way the meta bar shows them', () => {
    mountComp()
    expect(panelMeta({ id: 1, statusId: 1, priorityId: 2, technicianId: 42 }).entries).toEqual([
      { key: 'status', label: 'Open', color: '#00f' },
      { key: 'priority', label: 'P1', color: '#f00' },
      { key: 'assignee', label: 'Ravi Shah', user: true },
    ])
  })

  it('says Unassigned without a technician, but waits for a name that has not loaded', () => {
    mountComp()
    expect(panelMeta({ id: 1, technicianId: null }).entries).toEqual([
      { key: 'assignee', label: 'unassigned', user: true },
    ])
    expect(panelMeta({ id: 1, statusId: 99, priorityId: 9, technicianId: 77 }).entries).toEqual([])
  })
  it('drops the chips whose field is outside the allowed system fields', () => {
    mockTaskFields.value = [{ paramName: 'statusId', isSystemField: true }]
    mountComp()
    expect(panelMeta({ id: 1, statusId: 1, priorityId: 2, technicianId: null }).entries).toEqual([
      { key: 'status', label: 'Open', color: '#00f' },
    ])
    mockTaskFields.value = ALL_TASK_FIELDS
  })
})
