import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __tc: (k) => k }),
}))

vi.mock('@/modules/asset-management/helpers/option-map.js', () => ({
  agentOsPlatformOptions: vi.fn(() => []),
}))
vi.mock('@/modules/asset-management/helpers/agent-platform-count-map.js', () => ({
  agentPlatformMap: vi.fn(() => []),
}))
vi.mock('@/modules/computer/helpers/options-map.js', () => ({
  architectureOptions: vi.fn(() => []),
}))
vi.mock('../../discovery-service/count-box-node.vue', () => ({
  default: {
    name: 'CountBoxNode',
    props: ['boxNode', 'activeNode', 'title', 'countTotal', 'countSuccess', 'countFailed'],
    emits: ['select-node'],
    template: '<div class="stub-CountBoxNode" />',
  },
}))

const mockGetDiscoveryProgressHistoryApi = vi.fn(() => Promise.resolve({ items: [], total: 0 }))
vi.mock('@/modules/asset-management/api/agent-discovery-progress-api.js', () => ({
  getDiscoveryProgressHistoryApi: (...args) => mockGetDiscoveryProgressHistoryApi(...args),
}))

import { h } from 'vue'
import { shallowMountWithPlugins } from '@/tests/helpers/mount-helper'
import { agentOsPlatformOptions } from '@/modules/asset-management/helpers/option-map.js'
import { agentPlatformMap } from '@/modules/asset-management/helpers/agent-platform-count-map.js'
import { architectureOptions } from '@/modules/computer/helpers/options-map.js'
import AgentProgressHistory from '../agent-progress-history.vue'

describe('agent-scan-history/agent-progress-history.vue', () => {
  const baseProps = { item: { id: 42 } }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('mounts without errors', () => {
    const wrapper = shallowMountWithPlugins(AgentProgressHistory, { props: baseProps })
    expect(wrapper.exists()).toBe(true)
  })

  it('wires the search MInput to refreshList via @enterKey, not @update', () => {
    const wrapper = shallowMountWithPlugins(AgentProgressHistory, {
      props: baseProps,
      global: {
        stubs: {
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            template: '<div><slot name="add-controls" :refresh-list="() => {}" /></div>',
          },
        },
      },
    })
    const input = wrapper.findComponent({ name: 'MInput' })
    expect(input.exists()).toBe(true)
    expect(Object.keys(input.vm.$attrs)).not.toContain('onUpdate')
    expect(input.vm.$attrs).toHaveProperty('onEnterKey')
  })

  it('regression: getDiscoveryProgressHistory sends the current searchTerm as ipAddress filter', async () => {
    const wrapper = shallowMountWithPlugins(AgentProgressHistory, { props: baseProps })
    wrapper.vm.$.setupState.searchTerm = '192.168.1.1'
    await wrapper.vm.$nextTick()

    await wrapper.vm.$.setupState.getDiscoveryProgressHistory(10, 0)

    expect(mockGetDiscoveryProgressHistoryApi).toHaveBeenCalledWith(
      42,
      expect.objectContaining({ ipAddress: '192.168.1.1' }),
      10,
      0
    )
  })

  it('resolves with undefined when item.id is absent (no fetch attempted)', async () => {
    const wrapper = shallowMountWithPlugins(AgentProgressHistory, { props: { item: {} } })
    const result = await wrapper.vm.$.setupState.getDiscoveryProgressHistory(10, 0)

    expect(mockGetDiscoveryProgressHistoryApi).not.toHaveBeenCalled()
    expect(result).toBeUndefined()
  })
})

describe('agent-progress-history slots and handlers', () => {
  const refreshSpy = vi.fn()
  const row = {
    status: true,
    platform: 'windows',
    arch: 'x64',
    errorLog: ['boom', 'bang'],
  }
  const makeCrud = (listItem) => ({
    name: 'FlotoCrudContainer',
    methods: { refresh: refreshSpy },
    render() {
      const scope = { item: listItem, refreshList: vi.fn() }
      return h(
        'div',
        Object.entries(this.$slots).map(([n, slot]) => h('div', { 'data-slot': n }, slot(scope)))
      )
    },
  })
  const mountIt = (listItem = row, item = { id: 42, total: 10, ok: 6, bad: 4 }) =>
    shallowMountWithPlugins(AgentProgressHistory, {
      props: { item },
      global: {
        stubs: {
          FlotoCrudContainer: makeCrud(listItem),
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    agentPlatformMap.mockReturnValue([
      {
        type: 'count',
        title: 'All',
        totalParamName: 'total',
        successParamName: 'ok',
        failParamName: 'bad',
      },
      { type: 'windows', title: 'Win', successParamName: 'ok', failParamName: 'bad' },
    ])
    agentOsPlatformOptions.mockReturnValue([{ key: 'windows', text: 'Windows' }])
    architectureOptions.mockReturnValue([{ key: 'x64', text: '64-bit' }])
  })

  it('renders a count box per platform with totals only for the count node', () => {
    const boxes = mountIt().findAllComponents({ name: 'CountBoxNode' })
    expect(boxes).toHaveLength(2)
    expect(boxes[0].props()).toMatchObject({ countTotal: 10, countSuccess: 6, countFailed: 4 })
    expect(boxes[1].props('countTotal')).toBeUndefined()
  })

  it('renders row cells for status, platform, arch and error log', () => {
    const w = mountIt()
    expect(w.find('[data-slot="platform"]').text()).toBe('Windows')
    expect(w.find('[data-slot="arch"]').text()).toBe('64-bit')
    expect(w.find('[data-slot="errorLog"]').text()).toContain('1. boom')
    expect(w.find('[data-slot="errorLog"]').text()).toContain('2. bang')
    const icons = w.find('[data-slot="status"]').findAllComponents({ name: 'MIcon' })
    expect(icons[0].attributes('name')).toBe('check')
  })

  it('shows placeholders and the failure icon for empty rows', () => {
    const w = mountIt({ status: false, errorLog: [] })
    expect(w.find('[data-slot="platform"]').text()).toBe('---')
    expect(w.find('[data-slot="arch"]').text()).toBe('---')
    expect(w.find('[data-slot="status"]').findComponent({ name: 'MIcon' }).attributes('name')).toBe(
      'times'
    )
  })

  it('does not render the history table without an item id', () => {
    const w = mountIt(row, {})
    expect(w.findComponent({ name: 'FlotoCrudContainer' }).exists()).toBe(false)
    expect(w.findComponent({ name: 'MDivider' }).exists()).toBe(false)
  })

  it('selecting a platform node refreshes the list and filters by it', async () => {
    const w = mountIt()
    const win = w.findAllComponents({ name: 'CountBoxNode' })[1]
    win.vm.$emit('select-node', { type: 'windows', status: true })
    expect(refreshSpy).toHaveBeenCalled()
    await w.vm.$.setupState.getDiscoveryProgressHistory(5, 0)
    expect(mockGetDiscoveryProgressHistoryApi).toHaveBeenCalledWith(
      42,
      { ipAddress: '', status: true, platform: 'windows' },
      5,
      0
    )
  })

  it('count node filters only by status when one is set', async () => {
    const w = mountIt()
    w.vm.$.setupState.activeNode = { type: 'count', status: false }
    await w.vm.$.setupState.getDiscoveryProgressHistory(5, 0)
    expect(mockGetDiscoveryProgressHistoryApi).toHaveBeenLastCalledWith(
      42,
      { ipAddress: '', status: false },
      5,
      0
    )
    w.vm.$.setupState.activeNode = { type: 'count', status: undefined }
    await w.vm.$.setupState.getDiscoveryProgressHistory(5, 0)
    expect(mockGetDiscoveryProgressHistoryApi).toHaveBeenLastCalledWith(42, { ipAddress: '' }, 5, 0)
  })
})
