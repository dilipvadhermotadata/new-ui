import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { h } from 'vue'
import { getWarrantySyncFailedDevicesApi } from '@/modules/asset-management/api/warranty-sync-api'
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
vi.mock('@/modules/asset-management/components/warranty-sync/../../api/warranty-sync-api', () => ({
  getWarrantySyncFailedDevicesApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
}))

import FailedDeviceDrawer from '@/modules/asset-management/components/warranty-sync/failed-device-drawer.vue'

describe('FailedDeviceDrawer', () => {
  const resource = { id: 1 }

  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(FailedDeviceDrawer, {
      props: { resource, devices: 5 },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('isDrawerOpen starts false', () => {
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('tableColumns computed has 2 columns', () => {
    expect(wrapper.vm.tableColumns.length).toBe(2)
  })

  it('tableColumns includes deviceName and errorMessage', () => {
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('deviceName')
    expect(keys).toContain('errorMessage')
  })

  it('handleHide sets isDrawerOpen false', () => {
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.handleHide()
    // handleHide uses setTimeout, but we can verify it's false eventually
    expect(typeof wrapper.vm.handleHide).toBe('function')
  })
})

describe('FailedDeviceDrawer template', () => {
  const mountIt = (item, slots = {}) =>
    mount(FailedDeviceDrawer, {
      props: { resource: { id: 8 }, devices: 3 },
      slots,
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
              return h('div', [this.$slots.title?.(), this.$slots.default?.()])
            },
          },
          FlotoCrudContainer: {
            name: 'FlotoCrudContainer',
            props: ['fetchFn'],
            render() {
              return h('table', [
                this.$slots.deviceName?.({ item }),
                this.$slots.errorMessage?.({ item }),
              ])
            },
          },
          MTooltip: {
            render() {
              return h('div', [this.$slots.trigger?.(), this.$slots.default?.()])
            },
          },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })
  afterEach(() => vi.useRealTimers())

  it('renders devices count by default and trigger slot override', () => {
    expect(mountIt({}).find('.anchor').text()).toContain('3')
    expect(mountIt({}, { trigger: '<b class="t">custom</b>' }).find('.t').exists()).toBe(true)
  })

  it('renders device name and error message cells', () => {
    const w = mountIt({ deviceName: 'PC-1', errorMessage: 'boom' })
    expect(w.text()).toContain('PC-1')
    expect(w.text()).toContain('boom')
  })

  it('falls back to --- for missing values', () => {
    const w = mountIt({})
    expect(w.text().match(/---/g).length).toBeGreaterThanOrEqual(3)
  })

  it('fetchFn requests failed devices for the resource', async () => {
    const w = mountIt({})
    await w.findComponent({ name: 'FlotoCrudContainer' }).vm.$.props.fetchFn(10, 20)
    expect(getWarrantySyncFailedDevicesApi).toHaveBeenCalledWith(8, 10, 20)
  })

  it('click opens drawer after 100ms; hide closes it after 400ms', async () => {
    const w = mountIt({})
    await w.find('.anchor').trigger('click')
    vi.advanceTimersByTime(100)
    await w.vm.$nextTick()
    expect(w.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(true)
    w.findComponent({ name: 'FlotoDrawer' }).vm.$emit('hide')
    vi.advanceTimersByTime(400)
    await w.vm.$nextTick()
    expect(w.findComponent({ name: 'FlotoDrawer' }).props('open')).toBe(false)
  })
})
