/**
 * @testType Component
 * @covers src/modules/patch-management/components/patch-settings/file-server-build-history.vue
 * @description Tests rendering of build history list, column slot content, status/platform display, and drawer open/close behavior.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { h } from 'vue'

vi.mock('lodash/cloneDeep', () => ({
  default: (obj) => JSON.parse(JSON.stringify(obj)),
}))

const DrawerStub = {
  name: 'FlotoDrawer',
  props: ['open'],
  setup(_, { slots }) {
    return () => h('div', { class: 'drawer' }, [slots.title?.(), slots.default?.()])
  },
}
const CrudStub = {
  name: 'FlotoCrudContainer',
  props: ['fetchFn', 'columns'],
  setup(_, { slots }) {
    return () =>
      h('div', { class: 'crud-stub' }, [
        slots['add-controls']?.({ refreshList: () => {} }),
        slots.name?.({ item: { fileServerName: 'FS-1' } }),
        slots.platform?.({ item: { platform: 'windows' } }),
        slots.status?.({ item: { status: 'completed' } }),
        slots.version?.({ item: { version: '3.0' } }),
        slots.updatedTime?.({ item: { updatedTime: 1700000000 } }),
        slots.updatedTime?.({ item: {} }),
        slots.remark?.({ item: { remark: 'OK' } }),
        slots.remark?.({ item: {} }),
      ])
  },
}

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (key) => key,
    tc: (key) => key,
  }),
}))
vi.mock('@/filters/datetime', () => ({
  default: vi.fn((v) => `formatted-${v}`),
}))
vi.mock('@/constants', () => ({
  default: { FILE_SERVER_BUILD_HISTORY: 'file_server_build_history' },
}))

vi.mock('../../../patch-management-api', () => ({
  getFileServerBuildHistoryApi: vi.fn().mockResolvedValue({ items: [], total: 0 }),
}))

import FileServerBuildHistory from '../file-server-build-history.vue'
import { getFileServerBuildHistoryApi } from '../../../patch-management-api'

describe('FileServerBuildHistory Component', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.clearAllMocks()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('renders without errors', () => {
    expect(shallowMount(FileServerBuildHistory).exists()).toBe(true)
  })

  it('defines 6 table columns', () => {
    const wrapper = shallowMount(FileServerBuildHistory)
    expect(wrapper.vm.tableColumns).toHaveLength(6)
  })

  it('trigger opens drawer after delay', () => {
    const wrapper = shallowMount(FileServerBuildHistory)
    wrapper.vm.trigger()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.isDrawerOpen).toBe(true)
  })

  it('cancelAction closes drawer', () => {
    const wrapper = shallowMount(FileServerBuildHistory)
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.cancelAction()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('getFileServerBuildHistory delegates to API', async () => {
    const wrapper = shallowMount(FileServerBuildHistory)
    await wrapper.vm.getFileServerBuildHistory(10, 0)
    expect(getFileServerBuildHistoryApi).toHaveBeenCalled()
  })

  it('applyCriteria updates searchCriterias and refreshes', () => {
    const wrapper = shallowMount(FileServerBuildHistory)
    const refreshList = vi.fn()
    wrapper.vm.applyCriteria({ quals: [{ field: 'name' }] }, refreshList)
    expect(refreshList).toHaveBeenCalled()
  })

  it('cancelAction clears applied filter and refreshes list so reopen matches blank search bar', () => {
    const wrapper = shallowMount(FileServerBuildHistory)
    const refresh = vi.fn()
    wrapper.vm.$.setupState.listRef = { refresh }
    wrapper.vm.applyCriteria({ quals: [{ field: 'platform' }] }, () => {})
    wrapper.vm.cancelAction()
    expect(wrapper.vm.searchCriterias.quals).toEqual([])
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  it('cancelAction does not refresh when no filter is applied', () => {
    const wrapper = shallowMount(FileServerBuildHistory)
    const refresh = vi.fn()
    wrapper.vm.$.setupState.listRef = { refresh }
    wrapper.vm.cancelAction()
    expect(refresh).not.toHaveBeenCalled()
  })

  describe('slot rendering', () => {
    const mountWithSlots = () =>
      mount(FileServerBuildHistory, {
        global: {
          stubs: {
            FlotoDrawer: DrawerStub,
            FlotoCrudContainer: CrudStub,
          },
        },
      })

    it('renders drawer title with history label', () => {
      expect(mountWithSlots().html()).toContain('history')
    })

    it('renders data slots with values and fallbacks', () => {
      const html = mountWithSlots().html()
      expect(html).toContain('FS-1')
      expect(html).toContain('windows')
      expect(html).toContain('completed')
      expect(html).toContain('3.0')
      expect(html).toContain('OK')
    })

    it('renders updatedTime with formatted date and fallback', () => {
      const html = mountWithSlots().html()
      expect(html).toContain('formatted-1700000000')
      expect(html).toContain('---')
    })

    it('renders remark fallback as ---', () => {
      const html = mountWithSlots().html()
      expect(html).toContain('---')
    })
  })
})
