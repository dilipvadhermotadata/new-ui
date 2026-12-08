import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const { mockStatuses, mockKanbanColumns } = vi.hoisted(() => ({
  mockStatuses: { value: [] },
  mockKanbanColumns: { value: [] },
}))

vi.mock('@/state/status/helpers', () => ({
  useStatusComputed: () => ({
    get requestStatus() {
      return mockStatuses
    },
    get taskStatus() {
      return mockStatuses
    },
  }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    defaultKanbanStatusColumns: { value: () => mockKanbanColumns.value },
    theme: { value: 'light' },
  }),
}))

vi.mock('../kanban-column.vue', () => ({
  default: {
    name: 'KanbanColumn',
    template: '<div />',
    props: ['moduleName', 'columnKey', 'fetchFn', 'updateFn'],
    emits: ['start-dragging', 'stop-dragging', 'total-items', 'refresh-column'],
  },
}))

vi.mock('@constants', () => ({ default: { TASK: 'task' } }))

vi.mock('@/utils/color', () => ({
  getTagStyleFromColor: () => ({}),
}))

import KanbanCore from '../kanban-core.vue'

const baseProps = {
  moduleName: 'request',
  fetchFn: vi.fn().mockResolvedValue({ items: [], total: 0 }),
  updateFn: vi.fn().mockResolvedValue({}),
}

describe('KanbanCore', () => {
  it('renders without errors', () => {
    const wrapper = mount(KanbanCore, { props: baseProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('has required props', () => {
    const wrapper = mount(KanbanCore, { props: baseProps })
    expect(wrapper.props('moduleName')).toBe('request')
    expect(wrapper.props('fetchFn')).toBeDefined()
    expect(wrapper.props('updateFn')).toBeDefined()
  })

  it('initializes totalItemsData as empty object', () => {
    const wrapper = mount(KanbanCore, { props: baseProps })
    const ss = wrapper.vm.$.setupState
    expect(ss.totalItemsData).toEqual({})
  })

  it('getColumnItems calls fetchFn with statusId', () => {
    const wrapper = mount(KanbanCore, { props: baseProps })
    const ss = wrapper.vm.$.setupState
    ss.getColumnItems('status1', 10, 0)
    expect(baseProps.fetchFn).toHaveBeenCalledWith('status1', 10, 0)
  })

  it('refreshColumn increments statusUpdateCounts', () => {
    const wrapper = mount(KanbanCore, { props: baseProps })
    const ss = wrapper.vm.$.setupState
    ss.refreshColumn('status1')
    expect(ss.statusUpdateCounts['status1']).toBe(2)
    ss.refreshColumn('status1')
    expect(ss.statusUpdateCounts['status1']).toBe(3)
  })

  it('countTotalItems updates totalItemsData', () => {
    const wrapper = mount(KanbanCore, { props: baseProps })
    const ss = wrapper.vm.$.setupState
    ss.countTotalItems({ status1: 5 })
    expect(ss.totalItemsData['status1']).toBe(5)
  })

  describe('columns', () => {
    const TooltipStub = {
      name: 'MTooltip',
      template: '<div class="tip"><slot name="trigger" /><slot /></div>',
    }
    const mountCols = (props = {}) =>
      mount(KanbanCore, {
        props: { ...baseProps, ...props },
        global: { stubs: { MTooltip: TooltipStub } },
      })

    beforeEach(() => {
      mockKanbanColumns.value = []
      mockStatuses.value = [
        { key: 1, text: 'Open', color: '#111' },
        { key: 2, text: 'Closed' },
        { key: 3, text: 'Old', archived: true },
        { key: 4, text: 'Cancelled', systemName: 'Cancelled' },
      ]
    })

    it('renders a column per non-archived status', () => {
      const wrapper = mountCols()
      expect(wrapper.vm.$.setupState.columns.map((c) => c.key)).toEqual([1, 2, 4])
      expect(wrapper.findAllComponents({ name: 'KanbanColumn' })).toHaveLength(3)
      expect(wrapper.text()).toContain('Open')
    })

    it('drops the cancelled status for the task module', () => {
      const wrapper = mountCols({ moduleName: 'task' })
      expect(wrapper.vm.$.setupState.columns.map((c) => c.key)).toEqual([1, 2])
    })

    it('limits columns to the preferred kanban status columns', () => {
      mockKanbanColumns.value = [2]
      const wrapper = mountCols()
      expect(wrapper.vm.$.setupState.columns.map((c) => c.key)).toEqual([2])
    })

    it('returns no columns for a module without status data', () => {
      const wrapper = mountCols({ moduleName: 'unknown' })
      expect(wrapper.vm.$.setupState.columns).toEqual([])
    })

    it('forwards drag events and fetches items per column', () => {
      const wrapper = mountCols()
      const col = wrapper.findAllComponents({ name: 'KanbanColumn' })[0]
      col.vm.$emit('start-dragging')
      col.vm.$emit('stop-dragging')
      expect(wrapper.emitted('start-dragging')).toHaveLength(1)
      expect(wrapper.emitted('stop-dragging')).toHaveLength(1)
      col.props('fetchFn')(5, 10)
      expect(baseProps.fetchFn).toHaveBeenCalledWith(1, 5, 10)
    })

    it('shows the total badge from the column total-items event', async () => {
      const wrapper = mountCols()
      wrapper.findAllComponents({ name: 'KanbanColumn' })[0].vm.$emit('total-items', { 1: 7 })
      await wrapper.vm.$nextTick()
      expect(wrapper.find('span.bg-primary').text()).toBe('7')
    })

    it('refresh button and refresh-column event remount the column', async () => {
      const wrapper = mountCols()
      wrapper.findComponent({ name: 'MButton' }).vm.$emit('click')
      await wrapper.vm.$nextTick()
      expect(wrapper.vm.$.setupState.statusUpdateCounts[1]).toBe(2)
      wrapper.findAllComponents({ name: 'KanbanColumn' })[1].vm.$emit('refresh-column', 2)
      expect(wrapper.vm.$.setupState.statusUpdateCounts[2]).toBe(2)
    })

    it('reads the primary colour into the badge style', () => {
      const wrapper = mountCols()
      expect(wrapper.vm.$.setupState.currentStyle).toEqual({})
    })
  })
})
