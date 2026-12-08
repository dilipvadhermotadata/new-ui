import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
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

import ScheduleDrawer from '@/modules/asset-management/components/warranty-sync/schedule-drawer.vue'

describe('ScheduleDrawer', () => {
  const item = { id: 1, name: 'Item 1', syncSchedule: null }
  const updateFn = vi.fn(() => Promise.resolve())

  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(ScheduleDrawer, {
      props: { item, updateFn },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('isDrawerOpen starts false', () => {
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('currentEditing starts false', () => {
    expect(wrapper.vm.currentEditing).toBe(false)
  })

  it('cancelAction closes drawer', () => {
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.cancelAction()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('defaultSchedule computed merges syncSchedule defaults', () => {
    const ds = wrapper.vm.defaultSchedule
    expect(ds.syncSchedule.timeIntervalUnit).toBe('once')
    expect(ds.syncSchedule.monthlyScheduleType).toBe('date')
  })
})

import { mount } from '@vue/test-utils'
import { flushPromises } from '@vue/test-utils'

describe('ScheduleDrawer interactions', () => {
  const item = { id: 1, name: 'Item 1', syncSchedule: { timeIntervalUnit: 'daily' } }
  const updateFn = vi.fn(() => Promise.resolve())
  const submitSpy = vi.fn()
  const Drawer = {
    name: 'FlotoDrawerForm',
    props: ['open'],
    template:
      '<div><slot name="header" /><slot /><slot name="actions" :hide="() => $emit(\'cancel\')" :submit="() => $emit(\'submit\')" /></div>',
  }
  const Sched = { name: 'WarrantySyncSchedule', template: '<i />', methods: { submit: submitSpy } }
  const mountIt = (slots) =>
    mount(ScheduleDrawer, {
      props: { item, updateFn },
      slots,
      global: {
        stubs: {
          FlotoDrawerForm: Drawer,
          WarrantySyncSchedule: Sched,
          MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
          MButton: {
            emits: ['click'],
            template: '<button @click="$emit(\'click\')"><slot /></button>',
          },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    vi.useFakeTimers()
  })
  afterEach(() => vi.useRealTimers())

  it('opens drawer after delay on click, keeps defaultSchedule from item', async () => {
    const w = mountIt()
    await w.find('a').trigger('click')
    expect(w.findComponent(Drawer).props('open')).toBe(false)
    vi.advanceTimersByTime(400)
    await w.vm.$nextTick()
    expect(w.findComponent(Drawer).props('open')).toBe(true)
    expect(w.vm.defaultSchedule.syncSchedule.timeIntervalUnit).toBe('daily')
    expect(w.text()).toContain('schedule_for_item')
  })

  it('renders custom default slot instead of tooltip', () => {
    const w = mountIt({ default: '<span class="custom" />' })
    expect(w.find('.custom').exists()).toBe(true)
  })

  it('drawer submit delegates to schedule component submit', () => {
    const w = mountIt()
    w.findComponent(Drawer).vm.$emit('submit')
    expect(submitSpy).toHaveBeenCalled()
  })

  it('drawer cancel closes; save button shows only while editing', async () => {
    const w = mountIt()
    w.vm.isDrawerOpen = true
    expect(w.find('#save-btn').exists()).toBe(false)
    w.findComponent(Sched).vm.$emit('current-editing', true)
    await w.vm.$nextTick()
    expect(w.findAll('button').length).toBe(3)
    w.findComponent(Drawer).vm.$emit('cancel')
    expect(w.vm.isDrawerOpen).toBe(false)
  })

  it('handleScheduleSubmit calls updateFn then closes and emits refresh', async () => {
    const w = mountIt()
    w.vm.isDrawerOpen = true
    w.findComponent(Sched).vm.$emit('submit', { a: 1 })
    await vi.advanceTimersByTimeAsync(0)
    expect(updateFn).toHaveBeenCalledWith({ a: 1 })
    expect(w.vm.isDrawerOpen).toBe(false)
    expect(w.emitted('refresh')).toHaveLength(1)
  })

  it('handleScheduleToggle emits refresh after delay', async () => {
    const w = mountIt()
    w.vm.handleScheduleToggle({ b: 2 })
    await vi.advanceTimersByTimeAsync(0)
    expect(w.emitted('refresh')).toBeUndefined()
    await vi.advanceTimersByTimeAsync(400)
    expect(updateFn).toHaveBeenCalledWith({ b: 2 })
    expect(w.emitted('refresh')).toHaveLength(1)
  })
})
