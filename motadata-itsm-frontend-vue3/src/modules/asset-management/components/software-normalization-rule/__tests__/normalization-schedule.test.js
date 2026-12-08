import { describe, it, expect, vi } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import { h } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/components/schedule/daily-input.vue', () => ({
  default: { name: 'DailyInput', props: ['modelValue'], template: '<div />' },
}))
vi.mock('@/components/schedule/weekly-input.vue', () => ({
  default: { name: 'WeeklyInput', props: ['modelValue'], template: '<div />' },
}))
vi.mock('@/components/schedule/monthly-input.vue', () => ({
  default: { name: 'MonthlyInput', props: ['modelValue'], template: '<div />' },
}))
vi.mock('@/components/schedule/once-input.vue', () => ({
  default: { name: 'OnceInput', props: ['modelValue'], template: '<div />' },
}))

const getScheduleApi = vi.fn(() => Promise.resolve({ frequency: 'daily', enabled: true }))
const updateScheduleApi = vi.fn(() => Promise.resolve({ frequency: 'daily', enabled: false }))
const toggleScheduleApi = vi.fn(() => Promise.resolve({ frequency: 'daily', enabled: true }))

vi.mock('../../../api/software-normalization-rule-api', () => ({
  getScheduleApi: (...a) => getScheduleApi(...a),
  updateScheduleApi: (...a) => updateScheduleApi(...a),
  toggleScheduleApi: (...a) => toggleScheduleApi(...a),
}))

import NormalizationSchedule from '../normalization-schedule.vue'

describe('NormalizationScheduleDrawer', () => {
  it('mounts', () => {
    const w = shallowMount(NormalizationSchedule)
    expect(w.exists()).toBe(true)
  })

  it('scheduleFrequencyOptions returns 4 options', () => {
    const w = shallowMount(NormalizationSchedule)
    expect(w.vm.$.setupState.scheduleFrequencyOptions).toHaveLength(4)
  })

  it('handleCancel resets state', () => {
    const w = shallowMount(NormalizationSchedule)
    w.vm.$.setupState.isDrawerOpen = true
    w.vm.$.setupState.formData = { x: 1 }
    w.vm.$.setupState.handleCancel()
    expect(w.vm.$.setupState.isDrawerOpen).toBe(false)
    expect(w.vm.$.setupState.formData).toEqual({})
  })

  it('cancelEditing resets to defaultData', () => {
    const w = shallowMount(NormalizationSchedule)
    w.vm.$.setupState.editing = true
    w.vm.$.setupState.defaultData = { a: 1 }
    w.vm.$.setupState.cancelEditing()
    expect(w.vm.$.setupState.editing).toBe(false)
    expect(w.vm.$.setupState.formData).toEqual({ a: 1 })
  })

  it('getSchedule populates from api', async () => {
    const w = shallowMount(NormalizationSchedule)
    w.vm.$.setupState.getSchedule()
    await flushPromises()
    expect(w.vm.$.setupState.formData.frequency).toBe('daily')
  })

  it('handleTrigger emits trigger and opens drawer', () => {
    vi.useFakeTimers()
    const w = shallowMount(NormalizationSchedule)
    w.vm.$.setupState.handleTrigger()
    expect(w.emitted('trigger')).toBeTruthy()
    vi.runAllTimers()
    expect(w.vm.$.setupState.isDrawerOpen).toBe(true)
    vi.useRealTimers()
  })

  it('handleUpdate calls api and emits done', async () => {
    const w = shallowMount(NormalizationSchedule)
    w.vm.$.setupState.formData = { frequency: 'daily' }
    w.vm.$.setupState.handleUpdate()
    await flushPromises()
    expect(updateScheduleApi).toHaveBeenCalled()
    expect(w.emitted('done')).toBeTruthy()
    expect(w.vm.$.setupState.isDrawerOpen).toBe(false)
  })

  it('handleToggle calls toggleScheduleApi', async () => {
    const w = shallowMount(NormalizationSchedule)
    w.vm.$.setupState.handleToggle(true)
    await flushPromises()
    expect(toggleScheduleApi).toHaveBeenCalledWith({ enabled: true })
  })

  describe('rendered drawer', () => {
    const hide = vi.fn()
    const submit = vi.fn()
    const stubs = {
      FlotoDrawerForm: {
        name: 'FlotoDrawerForm',
        props: ['open'],
        emits: ['cancel', 'submit'],
        setup(_, { slots }) {
          return () =>
            h('div', [slots.header?.(), slots.default?.(), slots.actions?.({ hide, submit })])
        },
      },
      MSwitch: {
        name: 'MSwitch',
        props: ['checked'],
        emits: ['change'],
        setup(_, { slots }) {
          return () => h('div', [slots.checked?.(), slots.unchecked?.()])
        },
      },
      MIcon: {
        name: 'MIcon',
        props: ['name'],
        emits: ['click'],
        setup(props, { emit }) {
          return () => h('i', { 'data-icon': props.name, onClick: () => emit('click') })
        },
      },
      MButton: {
        name: 'MButton',
        emits: ['click'],
        setup(_, { slots, attrs, emit }) {
          return () =>
            h('button', { id: attrs.id, onClick: () => emit('click') }, slots.default?.())
        },
      },
    }
    const mountIt = async (data = { frequency: 'weekly', enabled: true }) => {
      getScheduleApi.mockResolvedValueOnce(data)
      const w = mount(NormalizationSchedule, { global: { stubs } })
      w.vm.$.setupState.getSchedule()
      await flushPromises()
      return w
    }

    it('shows the toggle and read-only frequency when not editing', async () => {
      const w = await mountIt()
      expect(w.findComponent({ name: 'MSwitch' }).exists()).toBe(true)
      expect(w.text()).toContain('weekly')
      expect(w.findComponent({ name: 'WeeklyInput' }).exists()).toBe(true)
      expect(w.find('#update-btn').exists()).toBe(false)
      expect(w.find('#cancel-done-btn').text()).toBe('done')
    })

    it('shows --- when no frequency is configured', async () => {
      const w = await mountIt({ enabled: false })
      expect(w.text()).toContain('---')
    })

    it.each([
      ['once', 'OnceInput'],
      ['daily', 'DailyInput'],
      ['monthly', 'MonthlyInput'],
    ])('renders %s input', async (frequency, name) => {
      const w = await mountIt({ frequency })
      expect(w.findComponent({ name }).exists()).toBe(true)
    })

    it('toggling the switch calls toggleScheduleApi and re-renders with the response', async () => {
      const w = await mountIt()
      toggleScheduleApi.mockResolvedValueOnce({ frequency: 'daily', enabled: false })
      w.findComponent({ name: 'MSwitch' }).vm.$emit('change', false)
      await flushPromises()
      expect(toggleScheduleApi).toHaveBeenLastCalledWith({ enabled: false })
      expect(w.vm.$.setupState.renderCount).toBe(2)
      expect(w.findComponent({ name: 'DailyInput' }).exists()).toBe(true)
    })

    it('pencil enters edit mode and times cancels it restoring data', async () => {
      const w = await mountIt()
      await w.find('[data-icon="pencil"]').trigger('click')
      expect(w.vm.$.setupState.editing).toBe(true)
      expect(w.findComponent({ name: 'MSwitch' }).exists()).toBe(false)
      expect(w.find('#update-btn').exists()).toBe(true)
      expect(w.find('#cancel-done-btn').text()).toBe('cancel')
      w.vm.$.setupState.formData = { frequency: 'monthly' }
      await w.vm.$nextTick()
      await w.find('[data-icon="times"]').trigger('click')
      expect(w.vm.$.setupState.editing).toBe(false)
      expect(w.vm.$.setupState.formData.frequency).toBe('weekly')
    })

    it('update button and cancel button use the drawer slot props', async () => {
      const w = await mountIt()
      w.vm.$.setupState.editing = true
      await w.vm.$nextTick()
      await w.find('#update-btn').trigger('click')
      await w.find('#cancel-done-btn').trigger('click')
      expect(submit).toHaveBeenCalled()
      expect(hide).toHaveBeenCalled()
    })

    it('opens via the trigger link and handles drawer submit/cancel events', async () => {
      vi.useFakeTimers()
      const w = mount(NormalizationSchedule, { global: { stubs } })
      await w.find('a').trigger('click')
      vi.advanceTimersByTime(400)
      vi.useRealTimers()
      await flushPromises()
      const drawer = w.findComponent({ name: 'FlotoDrawerForm' })
      expect(drawer.props('open')).toBe(true)
      drawer.vm.$emit('submit')
      await flushPromises()
      expect(updateScheduleApi).toHaveBeenCalled()
      expect(w.emitted('done')).toHaveLength(1)
      w.vm.$.setupState.isDrawerOpen = true
      drawer.vm.$emit('cancel')
      await w.vm.$nextTick()
      expect(drawer.props('open')).toBe(false)
    })
  })
})
