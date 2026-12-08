import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({
    user: {
      value: {
        id: 1,
        groups: [10],
        userType: 'technician',
        requesterRoles: [],
        requesterGroupId: [],
      },
    },
  }),
}))

vi.mock('@/state/technician', () => ({
  useTechnicianComputed: () => ({
    technicianOptions: {
      value: [
        { id: 1, groups: [10] },
        { id: 2, groups: [20] },
      ],
    },
  }),
}))

vi.mock('@/state/license', () => ({
  useLicenseComputed: () => ({
    hasProjectRequesterLicense: { value: false },
  }),
}))

vi.mock('@/composables/useTaskPermission', () => ({
  useTaskPermissions: () => ({}),
}))

vi.mock('@/constants', () => ({
  default: { PROJECT: 'project', TASK: 'task', REQUEST: 'request' },
}))

vi.mock('@/filters/duration', () => ({ default: (v) => `${v}ms` }))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))

const mockGetWorklogApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockGetProjectWorklogApi = vi.fn().mockResolvedValue({ items: [], total: 0 })
const mockCreateWorklogApi = vi.fn().mockResolvedValue({})
const mockUpdateWorklogApi = vi.fn().mockResolvedValue({})
const mockDeleteWorklogApi = vi.fn().mockResolvedValue({})
vi.mock('../api', () => ({
  getWorklogApi: (...args) => mockGetWorklogApi(...args),
  getProjectWorklogApi: (...args) => mockGetProjectWorklogApi(...args),
  createWorklogApi: (...args) => mockCreateWorklogApi(...args),
  updateWorklogApi: (...args) => mockUpdateWorklogApi(...args),
  deleteWorklogApi: (...args) => mockDeleteWorklogApi(...args),
}))

vi.mock('@/modules/users/users-api', () => ({
  getUsersApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@data/user', () => ({
  transformTechnicianPickerOptions: (u) => u,
}))

vi.mock('@/utils/emitter', () => ({
  default: { on: vi.fn(), off: vi.fn() },
}))

vi.mock('moment', () => ({
  default: { utc: (v) => ({ format: () => `time:${v}` }) },
}))

import WorklogContainer from '../worklog-container.vue'

const defaultProps = {
  resourceId: 100,
  moduleName: 'request',
  resource: { id: 100, technicianId: 1, groupId: 10 },
}

describe('WorklogContainer', () => {
  beforeEach(() => vi.clearAllMocks())

  const mountComp = (props = {}) =>
    mount(WorklogContainer, {
      props: { ...defaultProps, ...props },
      global: {
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            props: [
              'fetchFn',
              'updateFn',
              'scrollable',
              'createFn',
              'deleteFn',
              'defaultItem',
              'columns',
              'showNoData',
              'asTable',
              'usePadding',
            ],
            template:
              '<div class="crud-container"><slot name="add-controls" :create="() => {}" :refreshList="() => {}" /><slot name="no-data" /></div>',
            methods: { refresh: vi.fn(), showCreateForm: vi.fn() },
          },
          DetailEmptyState: {
            name: 'DetailEmptyState',
            props: ['icon', 'title', 'subtitle', 'size'],
            template: '<div class="detail-empty-state" />',
          },
          MAffix: { template: '<div><slot /></div>' },
          FlotoDeleteBtn: { template: '<div><slot /></div>' },
          FlotoTechnicianPicker: { template: '<div />' },
          WorkLogForm: { template: '<div />' },
        },
      },
    })

  it('renders without errors', () => {
    const wrapper = mountComp()
    expect(wrapper.exists()).toBe(true)
  })

  it('has correct default prop values', () => {
    const wrapper = mountComp()
    expect(wrapper.props('disabled')).toBe(false)
    expect(wrapper.props('groupId')).toBe(0)
    expect(wrapper.props('stickySearch')).toBe(false)
    expect(wrapper.props('offsetTop')).toBe(0)
  })

  it('passes usePadding through to the crud container, on by default', () => {
    const crud = (w) => w.findComponent({ name: 'FlotoCrudContainer' })
    expect(crud(mountComp()).props('usePadding')).toBe(true)
    expect(crud(mountComp({ usePadding: false })).props('usePadding')).toBe(false)
  })

  it('fills the crud no-data slot with the shared detail empty state', () => {
    const empty = mountComp().findComponent({ name: 'DetailEmptyState' })
    expect(empty.exists()).toBe(true)
    expect(empty.props('icon')).toBe('lucide-clock')
    expect(empty.props('title')).toBeTruthy()
  })

  it('getWorkLogs calls getWorklogApi for non-project modules', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    state.getWorkLogs(10, 0)
    expect(mockGetWorklogApi).toHaveBeenCalledWith('request', 100, 10, 0)
  })

  it('getWorkLogs calls getProjectWorklogApi for project module', () => {
    const wrapper = mountComp({ moduleName: 'project' })
    const state = wrapper.vm.$.setupState
    state.getWorkLogs(10, 0)
    expect(mockGetProjectWorklogApi).toHaveBeenCalledWith('project', 100, 10, 0)
  })

  it('defaultWorklog uses user.id when no allowedWorklogAccess rule', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.defaultWorklog.technicianId).toBe(1)
  })

  it('defaultWorklog uses resource.technicianId when allowedWorklogAccess is technicianId', () => {
    const wrapper = mountComp({
      customRules: { allowedWorklogAccess: 'technicianId' },
      resource: { technicianId: 5, groupId: 10 },
    })
    const state = wrapper.vm.$.setupState
    expect(state.defaultWorklog.technicianId).toBe(5)
  })

  it('defaultWorklog has timeBasedWorkLog false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.defaultWorklog.timeBasedWorkLog).toBe(false)
  })

  it('tableColumns includes action column when not disabled', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).toContain('actions')
  })

  it('tableColumns excludes action column when disabled', () => {
    const wrapper = mountComp({ disabled: true })
    const state = wrapper.vm.$.setupState
    const keys = state.tableColumns.map((c) => c.key)
    expect(keys).not.toContain('actions')
  })

  it('isAllowedWorklogAddAccess returns false when allowedWorklogAccess is empty string', () => {
    const wrapper = mountComp({ customRules: { allowedWorklogAccess: '' } })
    const state = wrapper.vm.$.setupState
    expect(state.isAllowedWorklogAddAccess).toBe(false)
  })

  it('isAllowedWorklogAddAccess returns true when isAllowedWorklogAccessForTask is set', () => {
    const wrapper = mountComp({ customRules: { isAllowedWorklogAccessForTask: true } })
    const state = wrapper.vm.$.setupState
    expect(state.isAllowedWorklogAddAccess).toBe(true)
  })

  it('calculateTimeTaken returns 0 when no timeTaken', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.calculateTimeTaken({ timeTaken: 0 })).toBe(0)
  })

  it('calculateTimeTaken returns duration for stopped worklog', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    const result = state.calculateTimeTaken({ timeTaken: 3600000, workLogState: 'stop' })
    expect(result).toBe('3600000ms')
  })

  it('isUpdateable returns true when isAllowedWorklogAccessForTask is set', () => {
    const wrapper = mountComp({ customRules: { isAllowedWorklogAccessForTask: true } })
    const state = wrapper.vm.$.setupState
    expect(state.isUpdateable({ technicianId: 2 })).toBe(true)
  })

  it('isUpdateable returns false when allowedWorklogAccess is empty', () => {
    const wrapper = mountComp({ customRules: { allowedWorklogAccess: '' } })
    const state = wrapper.vm.$.setupState
    expect(state.isUpdateable({ technicianId: 2 })).toBe(false)
  })

  it('isAllTechnicianWorklogAccess is true for all_technician rule with technician user', () => {
    const wrapper = mountComp({ customRules: { allowedWorklogAccess: 'all_technician' } })
    const state = wrapper.vm.$.setupState
    expect(state.isAllTechnicianWorklogAccess).toBe(true)
  })

  it('searchAffixed defaults to false', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.searchAffixed).toBe(false)
  })

  it('hasRequesterAccessToProject is false for request module', () => {
    const wrapper = mountComp()
    const state = wrapper.vm.$.setupState
    expect(state.hasRequesterAccessToProject).toBe(false)
  })

  describe('timer controls (form-rule disable)', () => {
    const runningTimer = {
      id: 7,
      technicianId: 1,
      timeBasedWorkLog: true,
      workLogState: 'start',
      timeTaken: 1000,
      timeRange: { startTime: 1, endTime: null },
      description: '',
    }

    const mountWithItem = (item, props = {}) =>
      mount(WorklogContainer, {
        props: {
          ...defaultProps,
          customRules: { isAllowedWorklogAccessForTask: true },
          ...props,
        },
        global: {
          stubs: {
            FlotoCrudContainer: {
              name: 'FlotoCrudContainer',
              props: ['columns'],
              data: () => ({ item }),
              template:
                '<table><tbody><tr><slot name="timeTaken" :item="item" :update="() => {}" /></tr></tbody></table>',
              methods: { refresh: vi.fn(), showCreateForm: vi.fn() },
            },
            MAffix: { template: '<div><slot /></div>' },
            FlotoDeleteBtn: {
              template: '<div class="timer-control"><slot name="trigger" /></div>',
            },
            FlotoTechnicianPicker: { template: '<div />' },
            MTooltip: { template: '<span><slot name="trigger" /></span>' },
            MIcon: { template: '<i />' },
          },
        },
      })

    it('shows stop and pause for a running timer when not disabled', () => {
      const wrapper = mountWithItem(runningTimer)
      expect(wrapper.find('.control-button.stop').exists()).toBe(true)
      expect(wrapper.find('.control-button.pause').exists()).toBe(true)
    })

    it('shows stop and play for a paused timer when not disabled', () => {
      const wrapper = mountWithItem({ ...runningTimer, workLogState: 'pause' })
      expect(wrapper.find('.control-button.stop').exists()).toBe(true)
      expect(wrapper.find('.control-button.play').exists()).toBe(true)
    })

    it('hides all timer controls when disabled', () => {
      const wrapper = mountWithItem(runningTimer, { disabled: true })
      expect(wrapper.findAll('.timer-control')).toHaveLength(0)
      expect(wrapper.find('.control-button').exists()).toBe(false)
    })

    it('still shows elapsed time for a running timer when disabled', () => {
      const wrapper = mountWithItem(runningTimer, { disabled: true })
      expect(wrapper.text()).toContain('time:1000')
    })
  })
})
