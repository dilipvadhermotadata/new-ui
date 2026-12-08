import { describe, it, expect, vi, beforeEach } from 'vitest'
import { h } from 'vue'
import { flushPromises } from '@vue/test-utils'

const mocks = vi.hoisted(() => ({ historyApi: vi.fn() }))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => `tc:${k}` }) }))
vi.mock('@/modules/asset-management/api/discovery-agents-api', () => ({
  agentTaskHistoryApi: (...a) => mocks.historyApi(...a),
}))
vi.mock('@/filters/datetime.js', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/constants', () => ({ default: { AGENT_TASK_HISTORY: 'agent_task_history' } }))

import { shallowMountWithPlugins, crudContainerStub } from '@/tests/helpers'
import AgentTaskHistoryDrawer from '../agent-task-history-drawer.vue'

const SearchBar = {
  name: 'FlotoSearchBar',
  props: ['moduleName'],
  emits: ['change'],
  template: '<div />',
}
const Title = {
  name: 'ResourceListTitle',
  props: ['name'],
  template: '<b class="title">{{ name }}</b>',
}
const Status = {
  name: 'ExecutionStatusCell',
  props: ['status'],
  template: '<i class="status">{{ status }}</i>',
}
const Row = {
  name: 'MRow',
  render() {
    return h('div', this.$slots.default?.())
  },
}
const Col = {
  name: 'MCol',
  render() {
    return h('div', this.$slots.default?.())
  },
}

const mountDrawer = (items = [{ id: 1 }]) => {
  const crud = crudContainerStub({ items })
  const wrapper = shallowMountWithPlugins(AgentTaskHistoryDrawer, {
    props: { resource: { id: 42 } },
    global: {
      stubs: {
        FlotoCrudContainer: crud.stub,
        FlotoSearchBar: SearchBar,
        ResourceListTitle: Title,
        ExecutionStatusCell: Status,
        MRow: Row,
        MCol: Col,
      },
    },
  })
  return { wrapper, crud }
}
const cell = (wrapper, key) => wrapper.find(`[data-slot="${key}"]`)

beforeEach(() => {
  vi.clearAllMocks()
  mocks.historyApi.mockResolvedValue({ items: [], total: 0 })
})

describe('AgentTaskHistoryDrawer rows', () => {
  const full = {
    id: 1,
    name: 'TASK-1',
    parentId: 'P-9',
    agentActionType: 'upgrade_agent',
    executionStatus: 'failed',
    lastStateChangeTime: 1700,
    result: 'Disk full',
  }

  it('renders every populated cell', () => {
    const { wrapper } = mountDrawer([full])
    expect(cell(wrapper, 'name').find('.title').text()).toBe('TASK-1')
    expect(cell(wrapper, 'parentId').text()).toBe('P-9')
    expect(cell(wrapper, 'agentActionType').text()).toBe('tc:upgrade_agent')
    expect(cell(wrapper, 'executionStatus').find('.status').text()).toBe('failed')
    expect(cell(wrapper, 'lastStateChangeTime').text()).toBe('dt:1700')
    expect(cell(wrapper, 'result').text()).toBe('Disk full')
  })

  it.each(['name', 'parentId', 'agentActionType', 'lastStateChangeTime', 'result'])(
    'shows a placeholder in the %s cell when the value is missing',
    (key) => {
      const { wrapper } = mountDrawer([{ id: 1 }])
      expect(cell(wrapper, key).text()).toBe('---')
    }
  )

  it('hands an absent execution status to the status cell as-is', () => {
    const { wrapper } = mountDrawer([{ id: 1 }])
    expect(wrapper.findComponent({ name: 'ExecutionStatusCell' }).props('status')).toBeUndefined()
  })
})

describe('AgentTaskHistoryDrawer data', () => {
  it('fetches history for the resource and returns the page unchanged', async () => {
    mocks.historyApi.mockResolvedValue({ items: [{ id: 3 }], total: 1 })
    const { wrapper } = mountDrawer()
    const page = await wrapper.vm.$.setupState.getAgentTaskHistory(20, 40)
    expect(mocks.historyApi).toHaveBeenCalledWith(
      42,
      { quals: [], type: 'FlatQualificationRest' },
      20,
      40
    )
    expect(page).toEqual({ items: [{ id: 3 }], total: 1 })
  })

  it('applies search criteria to the next fetch and refreshes the list', async () => {
    const { wrapper, crud } = mountDrawer()
    const criteria = { quals: [{ field: 'name' }], type: 'FlatQualificationRest' }
    wrapper.findComponent({ name: 'FlotoSearchBar' }).vm.$emit('change', criteria)
    await flushPromises()
    expect(crud.spies.refreshList).toHaveBeenCalled()
    await wrapper.vm.$.setupState.getAgentTaskHistory(10, 0)
    expect(mocks.historyApi.mock.calls[0][1]).toEqual(criteria)
  })

  it('searches the task history module', () => {
    const { wrapper } = mountDrawer()
    expect(wrapper.findComponent({ name: 'FlotoSearchBar' }).props('moduleName')).toBe(
      'agent_task_history'
    )
  })

  it('exposes refresh, which reloads the list', () => {
    const { wrapper, crud } = mountDrawer()
    wrapper.vm.refresh()
    expect(crud.exposed.refresh).toHaveBeenCalled()
  })
})
