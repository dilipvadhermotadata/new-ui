import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { h } from 'vue'
import { getWarrantySyncHistoryApi } from '@/modules/asset-management/api/warranty-sync-api'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: vi.fn(),
    replace: vi.fn(),
    back: vi.fn(),
    currentRoute: { value: { params: {}, query: {}, meta: {} } },
  }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('@/filters/datetime', () => ({ default: vi.fn((d) => String(d)) }))
vi.mock('@/modules/asset-management/components/warranty-sync/../../api/warranty-sync-api', () => ({
  getWarrantySyncHistoryApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

vi.mock('@/modules/asset-management/components/warranty-sync/failed-device-drawer.vue', () => ({
  default: { name: 'FailedDeviceDetailDrawer', template: '<i class="failed" />' },
}))

import HistoryDrawer from '@/modules/asset-management/components/warranty-sync/history-drawer.vue'

describe('HistoryDrawer', () => {
  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(HistoryDrawer, {
      props: { resourceId: 1 },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('isDrawerOpen starts false', () => {
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('tableColumns has 6 columns', () => {
    expect(wrapper.vm.tableColumns.length).toBe(6)
  })

  it('tableColumns contains status key', () => {
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('status')
  })

  it('renders FlotoDrawer', () => {
    expect(wrapper.findComponent({ name: 'FlotoDrawer' }).exists()).toBe(true)
  })
})

describe('HistoryDrawer slots', () => {
  const renderAll = (scope) => ({
    render() {
      return h(
        'div',
        Object.keys(this.$slots).map((n) => h('section', { 'data-slot': n }, this.$slots[n](scope)))
      )
    },
  })
  const mountIt = (item) =>
    mount(HistoryDrawer, {
      props: { resourceId: 7 },
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoAnchorLink: {
            emits: ['click'],
            render() {
              return h(
                'div',
                { class: 'anchor', onClick: () => this.$emit('click') },
                this.$slots.default?.()
              )
            },
          },
          FlotoDrawer: {
            name: 'FlotoDrawer',
            props: ['open'],
            emits: ['hide'],
            render() {
              return h('div', [
                this.$slots.title?.(),
                this.$slots.default?.(),
                this.$slots.actions?.({ hide: () => {} }),
              ])
            },
          },
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            props: ['fetchFn'],
            ...renderAll({ item }),
          },
          MTooltip: {
            render() {
              return h('div', [this.$slots.trigger?.(), this.$slots.default?.()])
            },
          },
        },
      },
    })

  beforeEach(() => vi.useFakeTimers())
  afterEach(() => vi.useRealTimers())

  it('renders row cells and failed drawer when devicesFailed > 0', () => {
    const w = mountIt({
      syncDate: 55,
      devicesProcessed: 10,
      devicesFailed: 2,
      devicesSkipped: 3,
      devicesUpdated: 5,
      status: 'done',
    })
    const text = w.text()
    expect(text).toContain('55')
    expect(text).toContain('10')
    expect(text).toContain('3')
    expect(text).toContain('5')
    expect(text).toContain('done')
    expect(w.find('.failed').exists()).toBe(true)
  })

  it('renders --- date and plain failed count when zero', () => {
    const w = mountIt({ syncDate: null, devicesFailed: 0, status: 's' })
    expect(w.text()).toContain('---')
    expect(w.find('.failed').exists()).toBe(false)
  })

  it('fetchFn forwards resource id, limit and offset', async () => {
    const w = mountIt({})
    await w.findComponent({ name: 'FlotoCrudContainer' }).vm.$.props.fetchFn(25, 50)
    expect(getWarrantySyncHistoryApi).toHaveBeenCalledWith(7, 25, 50)
  })

  it('trigger opens drawer after 100ms and hide closes it after 400ms', async () => {
    const w = mountIt({})
    await w.find('.anchor').trigger('click')
    expect(w.vm.isDrawerOpen).toBe(false)
    vi.advanceTimersByTime(100)
    expect(w.vm.isDrawerOpen).toBe(true)
    w.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
    vi.advanceTimersByTime(399)
    expect(w.vm.isDrawerOpen).toBe(true)
    vi.advanceTimersByTime(1)
    expect(w.vm.isDrawerOpen).toBe(false)
  })
})
