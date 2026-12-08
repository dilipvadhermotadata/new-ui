import { describe, it, expect, vi } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __tc: (k) => k }),
}))

vi.mock('@/constants', () => ({
  default: { ASSET: 'asset', CMDB: 'cmdb' },
}))

vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: { value: ['asset'] } }),
}))

const getDiscoveryProgressApi = vi.fn(() => Promise.resolve([]))
vi.mock('@/modules/asset-management/api/discovery-progress-api', () => ({
  getDiscoveryProgressApi: (...a) => getDiscoveryProgressApi(...a),
}))

vi.mock('../progress-history.vue', () => ({
  default: { name: 'ProgressHistory', template: '<div />' },
}))
vi.mock('../history-download-button.vue', () => ({
  default: { name: 'HistoryDownloadButton', template: '<div />' },
}))

vi.mock('../../../../helpers/asset-ci-label', () => ({
  assetCiTitle: vi.fn(() => 'asset_ci'),
}))

vi.mock('@/filters/datetime.js', () => ({ default: (x) => `dt:${x}` }))

import DiscoveryProgressListContainer from '../discovery-progress-list-container.vue'

describe('DiscoveryProgressListContainer', () => {
  it('mounts', () => {
    const w = shallowMount(DiscoveryProgressListContainer, { props: { status: 'running' } })
    expect(w.exists()).toBe(true)
  })

  it('tableColumns includes expected keys', () => {
    const w = shallowMount(DiscoveryProgressListContainer, { props: { status: 'running' } })
    const keys = w.vm.$.setupState.tableColumns.map((c) => c.key)
    expect(keys).toContain('networkName')
    expect(keys).toContain('actions')
  })

  it('hasAssetModule and hasCmdbModule computed', () => {
    const w = shallowMount(DiscoveryProgressListContainer, { props: { status: 'running' } })
    expect(w.vm.$.setupState.hasAssetModule).toBe(true)
    expect(w.vm.$.setupState.hasCmdbModule).toBe(false)
  })

  it('getDiscoveryProgress with running status', async () => {
    const w = shallowMount(DiscoveryProgressListContainer, { props: { status: 'running' } })
    await w.vm.$.setupState.getDiscoveryProgress(10, 0)
    const arg = getDiscoveryProgressApi.mock.calls[0][0]
    expect(arg.statuses).toEqual(['running'])
  })

  it('getDiscoveryProgress with completed status', async () => {
    getDiscoveryProgressApi.mockClear()
    const w = shallowMount(DiscoveryProgressListContainer, { props: { status: 'completed' } })
    await w.vm.$.setupState.getDiscoveryProgress(10, 0)
    const arg = getDiscoveryProgressApi.mock.calls[0][0]
    expect(arg.statuses).toEqual(['scheduled', 'completed', 'stopped', 'failed'])
  })

  it('getDiscoveryProgress with pending status', async () => {
    getDiscoveryProgressApi.mockClear()
    const w = shallowMount(DiscoveryProgressListContainer, { props: { status: 'pending' } })
    await w.vm.$.setupState.getDiscoveryProgress(10, 0)
    const arg = getDiscoveryProgressApi.mock.calls[0][0]
    expect(arg.statuses).toEqual(['pending'])
  })

  it('getDiscoveryProgress uses parentId pollerId when > 0', async () => {
    getDiscoveryProgressApi.mockClear()
    const w = shallowMount(DiscoveryProgressListContainer, {
      props: { status: 'running', parentId: 5 },
    })
    await w.vm.$.setupState.getDiscoveryProgress(10, 0)
    const arg = getDiscoveryProgressApi.mock.calls[0][0]
    expect(arg.pollerId).toEqual([5])
  })

  it('getDiscoveryProgress sends [0] when no parentId', async () => {
    getDiscoveryProgressApi.mockClear()
    const w = shallowMount(DiscoveryProgressListContainer, { props: { status: 'running' } })
    await w.vm.$.setupState.getDiscoveryProgress(10, 0)
    const arg = getDiscoveryProgressApi.mock.calls[0][0]
    expect(arg.pollerId).toEqual([0])
  })

  it('getDiscoveryProgress with searchTerm includes name', async () => {
    getDiscoveryProgressApi.mockClear()
    const w = shallowMount(DiscoveryProgressListContainer, { props: { status: 'running' } })
    w.vm.$.setupState.searchTerm = 'foo'
    await w.vm.$.setupState.getDiscoveryProgress(10, 0)
    expect(getDiscoveryProgressApi.mock.calls[0][0].name).toBe('foo')
  })
})

describe('DiscoveryProgressListContainer - slots', () => {
  const item = {
    id: 3,
    name: 'scan-a',
    networkName: 'net-a',
    networkScanType: 'full',
    networkScanSubmittedBy: 11,
    networkScanStartDate: 100,
    networkScanEndDate: 200,
    status: 'completed',
    scanPurpose: 'discovery',
    report: [],
  }
  const refreshList = vi.fn()
  const CrudStub = {
    props: ['fetchFn', 'columns'],
    setup(_, { slots }) {
      return () => Object.values(slots).map((s) => s({ item, refreshList }))
    },
  }
  const DrawerStub = {
    name: 'FlotoDrawer',
    props: ['open'],
    emits: ['hide'],
    setup(_, { slots }) {
      const hide = vi.fn()
      return () => [
        slots.title?.(),
        slots.trigger?.(),
        slots.default?.(),
        slots.actions?.({ hide }),
      ]
    },
  }
  const mountIt = () =>
    mount(DiscoveryProgressListContainer, {
      props: { status: 'running' },
      global: {
        stubs: {
          FlotoCrudContainer: CrudStub,
          FlotoDrawer: DrawerStub,
          MInput: {
            name: 'MInput',
            emits: ['update:modelValue', 'enterKey'],
            setup:
              (_, { slots }) =>
              () =>
                slots.prefix?.(),
          },
        },
      },
    })

  it('renders formatted cell values', () => {
    const text = mountIt().text()
    expect(text).toContain('scan-a')
    expect(text).toContain('full')
    expect(text).toContain('dt:100')
    expect(text).toContain('dt:200')
    expect(text).toContain('completed')
    expect(text).toContain('discovery')
    expect(text).toContain('history_of_name')
    expect(text).toContain('view_history')
    expect(text).toContain('done')
  })

  it('search input updates searchTerm and enterKey refreshes the list', async () => {
    const w = mountIt()
    const input = w.findComponent({ name: 'MInput' })
    input.vm.$emit('update:modelValue', 'abc')
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.searchTerm).toBe('abc')
    input.vm.$emit('enterKey')
    expect(refreshList).toHaveBeenCalled()
  })

  it('view history opens the drawer and hide closes it', async () => {
    const w = mountIt()
    expect(w.vm.$.setupState.currentSelectedItemId).toBeNull()
    await w.findComponent({ name: 'MButton' }).trigger('click')
    expect(w.vm.$.setupState.currentSelectedItemId).toBe(3)
    expect(w.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(true)
    w.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
    await w.vm.$nextTick()
    expect(w.vm.$.setupState.currentSelectedItemId).toBeNull()
  })
})
