import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

// The global FlotoCrudContainer stub renders no slots, so the search box, the
// module tabs and the per-column cells never reach the handlers behind them.

const api = vi.hoisted(() => ({
  getWorkflowsApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  deleteWorkflowApi: vi.fn().mockResolvedValue({}),
  toggleEnableApi: vi.fn().mockResolvedValue({}),
  bulkUpdateWorkflowApi: vi.fn().mockResolvedValue({}),
}))
const routeQuery = vi.hoisted(() => ({ value: {} }))
const replace = vi.hoisted(() => vi.fn())
const getModuleRoute = vi.hoisted(() => vi.fn((m, a, o) => ({ name: `${m}.${a}`, ...o })))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('vue-router', () => ({
  useRoute: () => ({
    get query() {
      return routeQuery.value
    },
  }),
  useRouter: () => ({ replace }),
}))
vi.mock('@/composables/useModules', () => ({ useModules: () => ({ getModuleRoute }) }))
vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    ASSET: 'asset',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    PROJECT: 'project',
    USER_LEAVE: 'user_leave',
    TASK: 'task',
    ADMIN: 'admin',
    ASSET_MOVEMENT: 'asset_movement',
  },
}))
vi.mock('@utils/date', () => ({ formatDateTime: (v) => `dt:${v}` }))
vi.mock('@components/automation-filter-picker.vue', () => ({
  default: {
    name: 'AutomationFilterPicker',
    props: ['modelValue'],
    emits: ['change'],
    template: '<div class="filter-picker" />',
  },
}))
vi.mock('../advanced-workflow-api', () => api)

import WorkflowList from '../views/list.vue'

const refreshList = vi.fn()

const FlotoCrudContainer = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'deleteFn', 'updateFn', 'bulkUpdateFn', 'columns'],
  template: `<div class="crud">
    <slot name="add-controls" :refreshList="refreshList" />
    <slot name="module-tabs" :refreshList="refreshList" />
    <slot name="enabled" :item="item" :update="update" />
    <slot name="moduleName" :item="item" />
    <slot name="trigger" :item="item" />
  </div>`,
  data: () => ({
    item: { id: 3, name: 'Escalate', enabled: true, moduleName: 'asset', description: 'A note' },
  }),
  setup() {
    return { refreshList, update: vi.fn() }
  },
}

const stubs = {
  FlotoCrudContainer,
  AdminPage: { name: 'AdminPage', template: '<div><slot /></div>' },
  MRow: { name: 'MRow', template: '<div><slot /></div>' },
  MCol: { name: 'MCol', template: '<div><slot /></div>' },
  MIcon: { name: 'MIcon', props: ['name'], template: '<i />' },
  MButton: { name: 'MButton', template: '<button><slot /></button>' },
  MTooltip: {
    name: 'MTooltip',
    template: '<div class="tooltip"><slot name="trigger" /><slot /></div>',
  },
  MSwitch: {
    name: 'MSwitch',
    props: ['checked'],
    emits: ['change'],
    template: '<button class="switch" />',
  },
  MInput: {
    name: 'MInput',
    props: ['modelValue', 'placeholder'],
    emits: ['update:modelValue', 'enterKey'],
    template: '<div class="search-box"><slot name="prefix" /></div>',
  },
  FlotoLink: { name: 'FlotoLink', props: ['to'], template: '<a><slot /></a>' },
  FlotoModuleTabs: {
    name: 'FlotoModuleTabs',
    props: ['modelValue', 'excludedModules'],
    emits: ['change'],
    template: '<div class="module-tabs" />',
  },
}

const mountList = (props = {}) => mount(WorkflowList, { props, global: { stubs } })
const st = (w) => w.vm.$.setupState

beforeEach(() => {
  vi.clearAllMocks()
  routeQuery.value = {}
  window.history.replaceState({}, '')
})

describe('WorkflowList — columns', () => {
  it('lists the standard columns for a non-asset module', () => {
    expect(st(mountList()).tableColumns.map((c) => c.key)).toEqual([
      'name',
      'type',
      'trigger',
      'createdAt',
      'version',
      'workflowVersionStatus',
      'enabled',
      'actions',
    ])
  })

  it('adds an asset-type column when scoped to assets', async () => {
    const w = mountList({ parentModule: 'asset' })
    expect(st(w).tableColumns.map((c) => c.key)).toContain('moduleName')
  })
})

describe('WorkflowList — filtering', () => {
  it('records the chosen filter and reloads', () => {
    const w = mountList()
    st(w).handleFilteTypeChange('automation', refreshList)
    expect(st(w).filterType).toBe('automation')
    expect(refreshList).toHaveBeenCalled()
  })

  it('reloads when the module tab changes', () => {
    const w = mountList()
    st(w).handleModuleTabChange('change', refreshList)
    expect(st(w).currentModule).toBe('change')
    expect(refreshList).toHaveBeenCalled()
  })

  it('ignores a tab change to the module already shown', () => {
    const w = mountList()
    st(w).handleModuleTabChange('request', refreshList)
    expect(refreshList).not.toHaveBeenCalled()
  })

  it('applies the filter change coming from the picker', async () => {
    const w = mountList()
    await w.findComponent({ name: 'AutomationFilterPicker' }).vm.$emit('change', 'automation')
    expect(st(w).filterType).toBe('automation')
    expect(refreshList).toHaveBeenCalled()
  })

  it('starts on the module the parent scopes it to', () => {
    expect(st(mountList({ parentModule: 'change' })).currentModule).toBe('change')
  })

  it('starts on request when nothing scopes it', () => {
    expect(st(mountList()).currentModule).toBe('request')
  })

  it('restores the module carried in the navigation state', () => {
    window.history.replaceState({ moduleName: 'release' }, '')
    expect(st(mountList()).currentModule).toBe('release')
  })
})

describe('WorkflowList — fetching', () => {
  it('queries with the current module, search and filter', async () => {
    const w = mountList()
    st(w).searchTerm = 'escalate'
    st(w).filterType = 'automation'
    await st(w).getWorkflows(25, 50)
    expect(api.getWorkflowsApi).toHaveBeenCalledWith(
      { moduleName: 'request', name: 'escalate', parentId: undefined, filterType: 'automation' },
      25,
      50
    )
  })

  it('scopes the query to the parent resource when embedded', async () => {
    const w = mountList({ parentModule: 'change', parentResourceId: 9 })
    await st(w).getWorkflows(10, 0)
    expect(api.getWorkflowsApi.mock.calls[0][0]).toMatchObject({
      moduleName: 'change',
      parentId: 9,
    })
  })

  it('redirects into the create screen when arriving with the setup flag', async () => {
    routeQuery.value = { _setup: '1' }
    const w = mountList()
    await st(w).getWorkflows(10, 0)
    expect(getModuleRoute).toHaveBeenCalledWith('advanced-workflow', 'create', {
      query: { _setup: '1', moduleName: 'request' },
    })
    expect(replace).toHaveBeenCalled()
  })

  it('stays on the list without the setup flag', async () => {
    const w = mountList()
    await st(w).getWorkflows(10, 0)
    expect(replace).not.toHaveBeenCalled()
  })

  it('still returns the page when the redirect throws', async () => {
    routeQuery.value = { _setup: '1' }
    replace.mockImplementationOnce(() => {
      throw new Error('nav aborted')
    })
    api.getWorkflowsApi.mockResolvedValueOnce({ items: [{ id: 1 }], total: 1 })
    const w = mountList()
    await expect(st(w).getWorkflows(10, 0)).resolves.toEqual({ items: [{ id: 1 }], total: 1 })
  })
})

describe('WorkflowList — row actions', () => {
  it('deletes against the current module', async () => {
    const w = mountList()
    await st(w).deleteWorkflow({ id: 3, moduleName: 'change' })
    expect(api.deleteWorkflowApi).toHaveBeenCalledWith('request', 3)
  })

  it('deletes an asset workflow against its own asset type', async () => {
    const w = mountList({ parentModule: 'asset' })
    await st(w).deleteWorkflow({ id: 3, moduleName: 'asset_hardware' })
    expect(api.deleteWorkflowApi).toHaveBeenCalledWith('asset_hardware', 3)
  })

  it('toggles a workflow on or off', async () => {
    const w = mountList()
    await st(w).updateWorkflow({ id: 3, disabled: true })
    expect(api.toggleEnableApi).toHaveBeenCalledWith('request', 3, { disabled: true })
  })

  it('bulk updates against the current module', async () => {
    const w = mountList()
    await st(w).bulkUpdateWorkflow([{ id: 3 }])
    expect(api.bulkUpdateWorkflowApi).toHaveBeenCalledWith('request', [{ id: 3 }])
  })

  it('inverts the switch into the disabled flag the api expects', async () => {
    const w = mountList()
    const update = w.findComponent({ name: 'FlotoCrudContainer' }).vm.update
    await w.find('.switch').trigger('click')
    await w.findComponent({ name: 'MSwitch' }).vm.$emit('change', false)
    expect(update).toHaveBeenCalledWith(expect.objectContaining({ disabled: true }))
  })
})

describe('WorkflowList — cells', () => {
  it('shows the description with a tooltip', () => {
    expect(mountList().find('.tooltip').exists()).toBe(true)
    expect(mountList().text()).toContain('A note')
  })

  it('shows a placeholder for a workflow with no description', () => {
    const w = mount(WorkflowList, {
      global: {
        stubs: {
          ...stubs,
          FlotoCrudContainer: {
            ...FlotoCrudContainer,
            data: () => ({ item: { id: 3, name: 'Escalate' } }),
          },
        },
      },
    })
    expect(w.find('.tooltip').exists()).toBe(false)
    expect(w.text()).toContain('---')
  })

  it('reflects the enabled state on the switch', () => {
    expect(mountList().findComponent({ name: 'MSwitch' }).props('checked')).toBe(true)
  })

  it('renders the search box', () => {
    expect(mountList().find('.search-box').exists()).toBe(true)
  })
})
