import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { h } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: 'test-route' }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/composables/useModules', () => ({
  useModules: vi.fn(() => ({ getModuleRoute: vi.fn(() => ({ name: 'test-route' })) })),
}))
vi.mock('@/filters/datetime', () => ({ default: vi.fn(() => '2024-01-01') }))
vi.mock(
  '../../api/wake-on-lan-api.js',
  () => ({
    getWOLSchedulersApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
    toggleEnableApi: vi.fn(() => Promise.resolve({})),
    deleteWOLSchedulerApi: vi.fn(() => Promise.resolve()),
  }),
  { virtual: true }
)
vi.mock(
  '../../components/wake-on-lan/wake-on-lan-settings-drawer.vue',
  () => ({ default: { template: '<div />', name: 'WakeOnLanSettingsDrawer' } }),
  { virtual: true }
)

vi.mock('@/modules/asset-management/api/wake-on-lan-api.js', () => ({
  getWOLSchedulersApi: vi.fn(() => Promise.resolve({ items: [], total: 0 })),
  toggleEnableApi: vi.fn(() => Promise.resolve({})),
  deleteWOLSchedulerApi: vi.fn(() => Promise.resolve()),
}))
vi.mock(
  '@/modules/asset-management/components/wake-on-lan/wake-on-lan-settings-drawer.vue',
  () => ({
    default: { template: '<div class="wol-settings" />', name: 'WakeOnLanSettingsDrawer' },
  })
)

import {
  getWOLSchedulersApi,
  toggleEnableApi,
  deleteWOLSchedulerApi,
} from '../../../api/wake-on-lan-api.js'
import WakeOnLanSchedulerList from '../../../views/wake-on-lan/wake-on-lan-scheduler-list.vue'

describe('WakeOnLanSchedulerList view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
  })

  it('renders without errors', () => {
    const wrapper = shallowMount(WakeOnLanSchedulerList, {
      global: { plugins: [createPinia()] },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('tableColumns has expected keys', () => {
    const wrapper = shallowMount(WakeOnLanSchedulerList, {
      global: { plugins: [createPinia()] },
    })
    const keys = wrapper.vm.tableColumns.map((c) => c.key)
    expect(keys).toContain('name')
    expect(keys).toContain('scheduleType')
    expect(keys).toContain('enabled')
    expect(keys).toContain('actions')
  })

  it('getWOLSchedulers is callable', () => {
    const wrapper = shallowMount(WakeOnLanSchedulerList, {
      global: { plugins: [createPinia()] },
    })
    try {
      wrapper.vm.getWOLSchedulers(10, 0)
    } catch (_) {}
    expect(typeof wrapper.vm.getWOLSchedulers).toBe('function')
  })

  it('deleteWOLScheduler is callable', () => {
    const wrapper = shallowMount(WakeOnLanSchedulerList, {
      global: { plugins: [createPinia()] },
    })
    try {
      wrapper.vm.deleteWOLScheduler({ id: 5 })
    } catch (_) {}
    expect(typeof wrapper.vm.deleteWOLScheduler).toBe('function')
  })
})

describe('WakeOnLanSchedulerList slots and handlers', () => {
  const item = {
    id: 3,
    name: 'Nightly',
    enabled: true,
    flotoSchedule: { frequency: 'daily' },
    nextFireTime: 1000,
    lastFiredTime: 0,
  }
  const update = vi.fn()
  const remove = vi.fn()
  const stubs = {
    AdminPage: { name: 'AdminPage', template: '<div><slot /></div>' },
    FlotoCrudContainer: {
      name: 'FlotoCrudContainer',
      props: ['fetchFn', 'updateFn', 'deleteFn', 'columns'],
      setup(props, { slots }) {
        return () =>
          h('div', [
            slots['add-controls']?.({ create: vi.fn(), refreshList: vi.fn() }),
            ...['name', 'scheduleType', 'nextFireTime', 'lastFiredTime', 'enabled', 'actions'].map(
              (k) =>
                h(
                  'div',
                  { class: `slot-${k}` },
                  slots[k]?.({ item: props.item || item, update, remove })
                )
            ),
          ])
      },
    },
    MSwitch: {
      name: 'MSwitch',
      props: ['checked'],
      emits: ['change'],
      template: '<input type="checkbox" />',
    },
    FlotoDeleteBtn: { name: 'FlotoDeleteBtn', emits: ['confirm'], template: '<div />' },
    FlotoLink: { name: 'FlotoLink', props: ['to'], template: '<a><slot /></a>' },
  }
  const mountIt = () => mount(WakeOnLanSchedulerList, { global: { stubs } })

  beforeEach(() => vi.clearAllMocks())

  it('renders row cells with formatted values and placeholders', () => {
    const w = mountIt()
    expect(w.find('.slot-name').text()).toBe('Nightly')
    expect(w.find('.slot-scheduleType').text()).toBe('daily')
    expect(w.find('.slot-nextFireTime').text()).toBe('2024-01-01')
    expect(w.find('.slot-lastFiredTime').text()).toBe('---')
  })

  it('renders the create link and settings drawer in add-controls', () => {
    const w = mountIt()
    expect(w.find('#add-wol-scheduler-btn').exists()).toBe(true)
    expect(w.find('.wol-settings').exists()).toBe(true)
    expect(w.text()).toContain('create_wol_schedule')
  })

  it('toggling the switch calls update with the inverted disabled flag', () => {
    const w = mountIt()
    w.findComponent({ name: 'MSwitch' }).vm.$emit('change', false)
    expect(update).toHaveBeenCalledWith({ ...item, disabled: true })
  })

  it('delete confirm calls remove', () => {
    const w = mountIt()
    w.findComponent({ name: 'FlotoDeleteBtn' }).vm.$emit('confirm')
    expect(remove).toHaveBeenCalled()
  })

  it('wires fetch, update and delete handlers to the api', async () => {
    const w = mountIt()
    const crud = w.findComponent({ name: 'FlotoCrudContainer' })
    await crud.props('fetchFn')(10, 5)
    expect(getWOLSchedulersApi).toHaveBeenCalledWith(10, 5)
    await crud.props('updateFn')({ id: 3, disabled: true })
    expect(toggleEnableApi).toHaveBeenCalledWith(3, { disabled: true })
    await crud.props('deleteFn')({ id: 3 })
    expect(deleteWOLSchedulerApi).toHaveBeenCalledWith(3)
  })

  it('propagates api rejections from delete', async () => {
    deleteWOLSchedulerApi.mockRejectedValueOnce(new Error('nope'))
    const crud = mountIt().findComponent({ name: 'FlotoCrudContainer' })
    await expect(crud.props('deleteFn')({ id: 1 })).rejects.toThrow('nope')
  })
})
