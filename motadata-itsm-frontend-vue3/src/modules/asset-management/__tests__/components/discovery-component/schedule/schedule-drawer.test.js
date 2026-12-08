import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k })),
}))
vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), back: vi.fn() }),
  useRoute: () => ({ params: {}, query: {}, meta: {}, name: '' }),
}))
vi.mock('../../../../components/discovery-component/schedule/discovery-schedule.vue', () => ({
  default: { name: 'DiscoverySchedule', template: '<div />' },
}))
vi.mock('../../../../components/discovery-component/schedule/polling-schedule.vue', () => ({
  default: { name: 'PollingSchedule', template: '<div />' },
}))
vi.mock('../../../../components/discovery-component/schedule/ping-schedule.vue', () => ({
  default: { name: 'PingSchedule', template: '<div />' },
}))

import ScheduleDrawer from '../../../../components/discovery-component/schedule/schedule-drawer.vue'

const mountIt = (props = {}) =>
  shallowMount(ScheduleDrawer, {
    props: { item: { id: 1, name: 'Item' }, updateFn: vi.fn(() => Promise.resolve()), ...props },
    global: { plugins: [createPinia()] },
  })

describe('ScheduleDrawer', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    vi.useFakeTimers()
  })

  it('renders without errors', () => {
    expect(mountIt().exists()).toBe(true)
  })

  it('initial state: drawer closed, currentTab=discoverySchedule, processing/editing false', () => {
    const vm = mountIt().vm
    expect(vm.isDrawerOpen).toBe(false)
    expect(vm.currentTab).toBe('discoverySchedule')
    expect(vm.processing).toBe(false)
    expect(vm.currentEditing).toBe(false)
    expect(vm.currentSelectedItemId).toBeNull()
  })

  it('triggerSchedule emits "trigger" and opens drawer after 400ms', () => {
    const wrapper = mountIt()
    wrapper.vm.triggerSchedule()
    expect(wrapper.emitted('trigger')).toHaveLength(1)
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    vi.advanceTimersByTime(400)
    expect(wrapper.vm.isDrawerOpen).toBe(true)
  })

  it('cancelAction closes the drawer', () => {
    const wrapper = mountIt()
    wrapper.vm.isDrawerOpen = true
    wrapper.vm.cancelAction()
    expect(wrapper.vm.isDrawerOpen).toBe(false)
  })

  it('defaultDiscoverySchedule fills hours/date defaults and merges item.discoverySchedule', () => {
    const wrapper = mountIt({
      item: { id: 1, name: 'X', discoverySchedule: { frequency: 'daily' } },
    })
    expect(wrapper.vm.defaultDiscoverySchedule).toMatchObject({
      id: 1,
      name: 'X',
      discoverySchedule: {
        timeIntervalUnit: 'hours',
        monthlyScheduleType: 'date',
        frequency: 'daily',
      },
    })
  })

  it('defaultPollingSchedule fills defaults', () => {
    const wrapper = mountIt({ item: { id: 1 } })
    expect(wrapper.vm.defaultPollingSchedule.pollingSchedule).toMatchObject({
      timeIntervalUnit: 'hours',
      monthlyScheduleType: 'date',
    })
  })

  it('defaultPingSchedule fills defaults', () => {
    const wrapper = mountIt({ item: { id: 1 } })
    expect(wrapper.vm.defaultPingSchedule.pingSchedule).toMatchObject({
      timeIntervalUnit: 'hours',
      monthlyScheduleType: 'date',
    })
  })

  it('handleUpdateSchedule delegates to the active tab ref', () => {
    const wrapper = mountIt()
    const submit = vi.fn()
    wrapper.vm.discoveryScheduleRef = { submit }
    wrapper.vm.currentTab = 'discoverySchedule'
    wrapper.vm.handleUpdateSchedule()
    expect(submit).toHaveBeenCalled()

    const submit2 = vi.fn()
    wrapper.vm.pollingScheduleRef = { submit: submit2 }
    wrapper.vm.currentTab = 'pollingSchedule'
    wrapper.vm.handleUpdateSchedule()
    expect(submit2).toHaveBeenCalled()

    const submit3 = vi.fn()
    wrapper.vm.pingScheduleRef = { submit: submit3 }
    wrapper.vm.currentTab = 'pingSchedule'
    wrapper.vm.handleUpdateSchedule()
    expect(submit3).toHaveBeenCalled()
  })

  it('handleDiscoveryScheduleSubmit calls updateFn and emits refresh on success', async () => {
    const updateFn = vi.fn(() => Promise.resolve())
    const wrapper = mountIt({ updateFn })
    wrapper.vm.isDrawerOpen = true
    await wrapper.vm.handleDiscoveryScheduleSubmit({ x: 1 })
    expect(updateFn).toHaveBeenCalledWith({ x: 1 })
    expect(wrapper.vm.isDrawerOpen).toBe(false)
    expect(wrapper.emitted('refresh')).toHaveLength(1)
  })

  it('handlePollingScheduleSubmit calls updateFn and emits refresh on success', async () => {
    const updateFn = vi.fn(() => Promise.resolve())
    const wrapper = mountIt({ updateFn })
    await wrapper.vm.handlePollingScheduleSubmit({ y: 2 })
    expect(updateFn).toHaveBeenCalledWith({ y: 2 })
    expect(wrapper.emitted('refresh')).toHaveLength(1)
  })

  it('handlePingScheduleSubmit calls updateFn and emits refresh on success', async () => {
    const updateFn = vi.fn(() => Promise.resolve())
    const wrapper = mountIt({ updateFn })
    await wrapper.vm.handlePingScheduleSubmit({ z: 3 })
    expect(updateFn).toHaveBeenCalledWith({ z: 3 })
    expect(wrapper.emitted('refresh')).toHaveLength(1)
  })

  it('handleScheduleToggle delays refresh by 400ms after updateFn resolves', async () => {
    const updateFn = vi.fn(() => Promise.resolve())
    const wrapper = mountIt({ updateFn })
    wrapper.vm.handleScheduleToggle({ enabled: true })
    await Promise.resolve()
    await Promise.resolve()
    expect(updateFn).toHaveBeenCalledWith({ enabled: true })
    expect(wrapper.emitted('refresh')).toBeUndefined()
    vi.advanceTimersByTime(400)
    expect(wrapper.emitted('refresh')).toHaveLength(1)
  })
})

describe('ScheduleDrawer template', () => {
  const updateFn = vi.fn(() => Promise.resolve())
  const mountFull = (props = {}, slots = {}) =>
    mount(ScheduleDrawer, {
      props: { item: { id: 3, name: 'Disc' }, updateFn, ...props },
      slots,
      global: {
        plugins: [createPinia()],
        stubs: {
          FlotoDrawerForm: {
            name: 'FlotoDrawerForm',
            props: ['open'],
            emits: ['cancel', 'submit'],
            render() {
              return h('div', [
                this.$slots.header?.(),
                this.$slots.default?.(),
                this.$slots.actions?.({
                  submit: () => this.$emit('submit'),
                  hide: () => this.$emit('cancel'),
                }),
              ])
            },
          },
          MTooltip: {
            render() {
              return h('div', [this.$slots.trigger?.(), this.$slots.default?.()])
            },
          },
          MTab: {
            name: 'MTab',
            props: ['activeKey'],
            emits: ['update:activeKey'],
            render() {
              return h('div', this.$slots.default?.())
            },
          },
          MTabPane: {
            name: 'MTabPane',
            props: ['tab'],
            render() {
              return h('i', { class: 'pane' }, this.tab)
            },
          },
          MButton: {
            props: ['id'],
            emits: ['click'],
            render() {
              return h(
                'button',
                { id: this.id, onClick: () => this.$emit('click') },
                this.$slots.default?.()
              )
            },
          },
        },
      },
    })

  beforeEach(() => {
    vi.clearAllMocks()
    vi.useRealTimers()
  })

  it('header shows item name; ping tab only when allowed', () => {
    expect(mountFull().text()).toContain('schedule_for_name')
    expect(mountFull().findAll('.pane')).toHaveLength(2)
    expect(mountFull({ allowedPingSchedule: true }).findAll('.pane')).toHaveLength(3)
  })

  it('trigger button remembers the selected item and anchor click emits trigger', async () => {
    const w = mountFull()
    const trigger = w.findAll('button')[0]
    await trigger.trigger('click')
    expect(w.vm.currentSelectedItemId).toBe(3)
    expect(w.emitted('trigger')).toBeTruthy()
  })

  it('renders default slot instead of tooltip trigger', () => {
    const w = mountFull({}, { default: '<span class="custom" />' })
    expect(w.find('.custom').exists()).toBe(true)
  })

  it.each([
    ['discoverySchedule', 'DiscoverySchedule'],
    ['pollingSchedule', 'PollingSchedule'],
    ['pingSchedule', 'PingSchedule'],
  ])('tab %s renders only %s and wires current-editing + submit', async (tab, comp) => {
    const w = mountFull({ allowedPingSchedule: true })
    w.findComponent({ name: 'MTab' }).vm.$emit('update:activeKey', tab)
    await w.vm.$nextTick()
    const child = w.findComponent({ name: comp })
    expect(child.exists()).toBe(true)
    expect(
      ['DiscoverySchedule', 'PollingSchedule', 'PingSchedule'].filter((c) =>
        w.findComponent({ name: c }).exists()
      )
    ).toEqual([comp])
    child.vm.$emit('current-editing', true)
    await w.vm.$nextTick()
    expect(w.vm.currentEditing).toBe(true)
    expect(w.find('#save-btn').exists()).toBe(true)
    child.vm.$emit('submit', { z: 1 })
    await flushPromises()
    expect(updateFn).toHaveBeenCalledWith({ z: 1 })
    expect(w.emitted('refresh')).toHaveLength(1)
    expect(w.vm.isDrawerOpen).toBe(false)
  })

  it('discovery child receives defaults and toggle update-fn refreshes after delay', async () => {
    vi.useFakeTimers()
    const w = mountFull()
    const child = w.findComponent({ name: 'DiscoverySchedule' })
    expect(child.attributes('default-data')).toBeDefined()
    child.vm.$.vnode.props['update-fn']({ t: 1 })
    await vi.advanceTimersByTimeAsync(0)
    expect(updateFn).toHaveBeenCalledWith({ t: 1 })
    expect(w.emitted('refresh')).toBeUndefined()
    await vi.advanceTimersByTimeAsync(400)
    expect(w.emitted('refresh')).toHaveLength(1)
    vi.useRealTimers()
  })

  it('save button submits the active tab; cancel button closes the drawer', async () => {
    const w = mountFull()
    const submit = vi.fn()
    w.findComponent({ name: 'DiscoverySchedule' }).vm.$emit('current-editing', true)
    await w.vm.$nextTick()
    w.vm.discoveryScheduleRef = { submit }
    await w.find('#save-btn').trigger('click')
    expect(submit).toHaveBeenCalled()
    w.vm.isDrawerOpen = true
    await w.find('#cancel-btn').trigger('click')
    expect(w.vm.isDrawerOpen).toBe(false)
  })
})
