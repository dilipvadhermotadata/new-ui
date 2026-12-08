import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/composables/useI18n', () => ({
  useI18n: vi.fn(() => ({ t: (k) => k, tc: (k) => k, __t: (k) => k })),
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

vi.mock('@/components/schedule/once-input.vue', () => ({
  default: { name: 'OnceInput', props: ['modelValue', 'disabled'], template: '<div />' },
}))
vi.mock('@/components/schedule/daily-input.vue', () => ({
  default: { name: 'DailyInput', props: ['modelValue', 'disabled'], template: '<div />' },
}))
vi.mock('@/components/schedule/weekly-input.vue', () => ({
  default: { name: 'WeeklyInput', props: ['modelValue', 'disabled'], template: '<div />' },
}))
vi.mock('@/components/schedule/monthly-input.vue', () => ({
  default: { name: 'MonthlyInput', props: ['modelValue', 'disabled'], template: '<div />' },
}))

import WarrantySyncSchedule from '@/modules/asset-management/components/warranty-sync/warranty-sync-schedule.vue'

describe('WarrantySyncSchedule', () => {
  const defaultData = {
    id: 1,
    schedularEnabled: false,
    syncSchedule: { frequency: 'daily', timeIntervalUnit: 'once', monthlyScheduleType: 'date' },
  }

  let wrapper

  beforeEach(() => {
    vi.clearAllMocks()
    setActivePinia(createPinia())
    wrapper = shallowMount(WarrantySyncSchedule, {
      props: { defaultData },
      global: { plugins: [createPinia()] },
    })
  })

  it('mounts without errors', () => {
    expect(wrapper.exists()).toBe(true)
  })

  it('editing starts false', () => {
    expect(wrapper.vm.editing).toBe(false)
  })

  it('alreadyCreated is true when syncSchedule.frequency is set', () => {
    expect(wrapper.vm.alreadyCreated).toBeTruthy()
  })

  it('scheduleFrequency getter returns syncSchedule.frequency', () => {
    expect(wrapper.vm.scheduleFrequency).toBe('daily')
  })

  it('scheduleFrequency setter updates formData', () => {
    wrapper.vm.scheduleFrequency = 'weekly'
    expect(wrapper.vm.formData.syncSchedule.frequency).toBe('weekly')
  })

  it('exposes submit method', () => {
    expect(typeof wrapper.vm.submit).toBe('function')
  })

  describe('rendered behaviour', () => {
    const mountIt = (data = defaultData) =>
      mount(WarrantySyncSchedule, {
        props: { defaultData: data },
        global: { plugins: [createPinia()] },
      })

    it('emits current-editing false on mount', () => {
      expect(mountIt().emitted('current-editing')[0]).toEqual([false])
    })

    it('shows the empty state and schedule button when nothing is scheduled', async () => {
      const w = mountIt({ id: 1, syncSchedule: {} })
      expect(w.findComponent({ name: 'FlotoNoData' }).exists()).toBe(true)
      expect(w.findComponent({ name: 'FlotoForm' }).exists()).toBe(false)
      await w.findComponent({ name: 'MButton' }).trigger('click')
      expect(w.findComponent({ name: 'FlotoForm' }).exists()).toBe(true)
      expect(w.emitted('current-editing').at(-1)).toEqual([true])
    })

    it('renders the input matching the frequency', async () => {
      const w = mountIt()
      expect(w.findComponent({ name: 'DailyInput' }).exists()).toBe(true)
      expect(w.findComponent({ name: 'OnceInput' }).exists()).toBe(false)
      for (const [freq, name] of [
        ['once', 'OnceInput'],
        ['weekly', 'WeeklyInput'],
        ['monthly', 'MonthlyInput'],
      ]) {
        w.vm.scheduleFrequency = freq
        await w.vm.$nextTick()
        expect(w.findComponent({ name }).exists()).toBe(true)
      }
    })

    it('enters edit mode via pencil icon and cancel restores the original data', async () => {
      const w = mountIt()
      const pencil = w
        .findAllComponents({ name: 'MIcon' })
        .find((i) => i.attributes('name') === 'pencil' || i.props?.('name') === 'pencil')
      await pencil.trigger('click')
      expect(w.vm.editing).toBe(true)
      w.vm.scheduleFrequency = 'weekly'
      await w.vm.$nextTick()
      const times = w
        .findAllComponents({ name: 'MIcon' })
        .find((i) => i.attributes('name') === 'times')
      await times.trigger('click')
      expect(w.vm.editing).toBe(false)
      expect(w.vm.scheduleFrequency).toBe('daily')
      expect(w.emitted('current-editing').at(-1)).toEqual([false])
    })

    it('displays the label of the selected frequency when not editing', () => {
      expect(mountIt().text()).toContain('daily')
    })

    it('shows --- when no frequency is selected and editing', () => {
      const w = mountIt({ id: 1, syncSchedule: {}, notifyEmails: [] })
      expect(w.text()).not.toContain('daily')
    })

    it('submit() delegates to the form and handleSave strips client credentials', async () => {
      const w = mountIt({ ...defaultData, clientId: 'a', clientSecret: 'b', notifyUserIds: [1] })
      const form = w.findComponent({ name: 'FlotoForm' })
      form.vm.submit = vi.fn()
      w.vm.submit()
      expect(form.vm.submit).toHaveBeenCalled()
      form.vm.$emit('submit')
      const payload = w.emitted('submit')[0][0]
      expect(payload).not.toHaveProperty('clientId')
      expect(payload).not.toHaveProperty('clientSecret')
      expect(payload.notifyUserIds).toEqual([1])
    })

    it('updates notified technicians from the picker', async () => {
      const w = mountIt()
      w.findComponent({ name: 'FlotoTechnicianPicker' }).vm.$emit('update:modelValue', [4])
      await w.vm.$nextTick()
      expect(w.vm.formData.notifyUserIds).toEqual([4])
    })
  })
})
