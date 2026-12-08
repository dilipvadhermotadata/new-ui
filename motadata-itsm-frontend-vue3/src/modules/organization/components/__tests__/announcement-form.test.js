import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
const h = vi.hoisted(() => ({ msp: null }))
vi.mock('@/state/msp-config/helpers', async () => {
  const { ref } = await import('vue')
  h.msp = ref(false)
  return { useMspConfigComputed: () => ({ enableMsp: h.msp }) }
})
vi.mock('../../helpers/announcement-permissions', () => ({
  SupportPortalPermissionOptions: vi.fn(() => [
    { key: 'all_requester_user', text: 'All Requesters' },
    { key: 'requester_group', text: 'Requester Group' },
  ]),
  TechnicianPortalPermissionOptions: vi.fn(() => [
    { key: 'all_technician', text: 'All Technicians' },
    { key: 'technician_group', text: 'Technician Group' },
  ]),
}))
vi.mock('@/modules/organization/components/utils.js', () => ({
  getValidationRulesForDuration: vi.fn(() => ({})),
}))
vi.mock('@/components/data-picker/company-picker.vue', () => ({
  default: { template: '<div />', name: 'CompanyPicker' },
}))

import AnnouncementForm from '../announcement-form.vue'

function mount(props = {}) {
  return shallowMount(AnnouncementForm, {
    props: {
      announcement: { name: '', startTime: 0, endTime: 0, showOnSupportPortal: false },
      ...props,
    },
  })
}

describe('AnnouncementForm component', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    h.msp.value = false
  })

  it('renders without errors', () => {
    expect(mount().exists()).toBe(true)
  })

  it('supportPortalOptions has all_requester_user option', () => {
    const wrapper = mount()
    expect(wrapper.vm.supportPortalOptions.some((o) => o.key === 'all_requester_user')).toBe(true)
  })

  it('technicianPortalOptions has all_technician option', () => {
    const wrapper = mount()
    expect(wrapper.vm.technicianPortalOptions.some((o) => o.key === 'all_technician')).toBe(true)
  })

  it('responseTimeValidations includes required and nonzero', () => {
    const wrapper = mount({
      announcement: { name: '', durationUnit: 'hours' },
      allowDuration: true,
    })
    expect(wrapper.vm.responseTimeValidations.required).toBe(true)
    expect(wrapper.vm.responseTimeValidations.nonzero).toBe(true)
  })

  it('allowDuration prop defaults to false', () => {
    const wrapper = mount()
    expect(wrapper.props('allowDuration')).toBe(false)
  })

  it('affixToolbar prop defaults to true', () => {
    const wrapper = mount()
    expect(wrapper.props('affixToolbar')).toBe(true)
  })

  it('renders MRow as root element', () => {
    const wrapper = mount()
    expect(wrapper.html()).toContain('stub-MRow')
  })

  it('accepts allowDuration prop', () => {
    const wrapper = mount({ allowDuration: true })
    expect(wrapper.props('allowDuration')).toBe(true)
  })

  it('accepts affixToolbar prop', () => {
    const wrapper = mount({ affixToolbar: false })
    expect(wrapper.props('affixToolbar')).toBe(false)
  })

  it('supportPortalOptions has multiple options', () => {
    const wrapper = mount()
    expect(wrapper.vm.supportPortalOptions.length).toBeGreaterThan(1)
  })

  it('technicianPortalOptions has multiple options', () => {
    const wrapper = mount()
    expect(wrapper.vm.technicianPortalOptions.length).toBeGreaterThan(1)
  })

  it('respects announcement prop', () => {
    const announcement = {
      name: 'Holiday',
      startTime: 100,
      endTime: 200,
      showOnSupportPortal: true,
    }
    const wrapper = mount({ announcement })
    expect(wrapper.props('announcement')).toEqual(announcement)
  })

  it('binds the Start Date picker max-date to announcement.endTime (TFS-46134)', () => {
    const announcement = {
      name: 'Holiday',
      startTime: 100,
      endTime: 200,
      showOnSupportPortal: true,
    }
    const wrapper = mount({ announcement })
    const startDatePicker = wrapper.find('#start-date-picker .stub-FlotoDatePicker')
    expect(startDatePicker.exists()).toBe(true)
    expect(startDatePicker.attributes('max-date')).toBe('200')
  })
  it('disabledStartTime blocks times after the selected end date-time (TFS-46134)', () => {
    const endTime = new Date(2026, 7, 25, 12, 7).getTime()
    const wrapper = mount({
      announcement: { name: 'Holiday', startTime: 0, endTime, showOnSupportPortal: false },
    })
    const isDisabled = wrapper.vm.disabledStartTime
    expect(isDisabled(new Date(2026, 7, 25, 13, 12))).toBe(true)
    expect(isDisabled(new Date(2026, 7, 25, 12, 7))).toBe(false)
    expect(isDisabled(new Date(2026, 7, 25, 11, 30))).toBe(false)
  })

  it('disabledEndTime blocks times before the selected start date-time (TFS-46134)', () => {
    const startTime = new Date(2026, 7, 25, 13, 12).getTime()
    const wrapper = mount({
      announcement: { name: 'Holiday', startTime, endTime: 0, showOnSupportPortal: false },
    })
    const isDisabled = wrapper.vm.disabledEndTime
    expect(isDisabled(new Date(2026, 7, 25, 12, 7))).toBe(true)
    expect(isDisabled(new Date(2026, 7, 25, 13, 12))).toBe(false)
    expect(isDisabled(new Date(2026, 7, 25, 14, 0))).toBe(false)
  })

  it('requires at least one portal switch to be on', () => {
    const bothOff = mount({
      announcement: { showOnSupportPortal: false, showOnTechnicianPortal: false },
    })
    expect(bothOff.vm.portalSelected).toBeUndefined()
    expect(bothOff.find('#show-on-support-portal').attributes('rules')).toBe('required')
    expect(bothOff.find('#show-on-tech-portal').attributes('rules')).toBe('required')
    expect(mount({ announcement: { showOnSupportPortal: true } }).vm.portalSelected).toBe(true)
    expect(mount({ announcement: { showOnTechnicianPortal: true } }).vm.portalSelected).toBe(true)
  })

  it('disables the audience controls only when the form is disabled', () => {
    const control = (wrapper, id) => wrapper.find(`${id} > *`).attributes('disabled')
    const ids = [
      '#start-date-picker',
      '#end-date-picker',
      '#show-on-support-portal',
      '#notify-by-email',
    ]
    const enabled = mount()
    ids.forEach((id) => expect(control(enabled, id)).toBe('false'))
    const disabled = mount({ disabled: true })
    ids.forEach((id) => expect(control(disabled, id)).toBe('true'))
    expect(control(disabled, '#description-input')).toBeUndefined()
  })

  it('shows Notify by email in the module and in workflow/action usages', () => {
    expect(mount().find('#notify-by-email').exists()).toBe(true)
    expect(mount({ allowDuration: true }).find('#notify-by-email').exists()).toBe(true)
  })

  it('leaves times unrestricted while the opposite bound is unset (TFS-46134)', () => {
    const wrapper = mount({
      announcement: { name: 'Holiday', startTime: 0, endTime: 0, showOnSupportPortal: false },
    })
    expect(wrapper.vm.disabledStartTime(new Date(2026, 7, 25, 13, 12))).toBe(false)
    expect(wrapper.vm.disabledEndTime(new Date(2026, 7, 25, 13, 12))).toBe(false)
  })

  describe('rendered fields', () => {
    const item = (wrapper, id) =>
      wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)
    const base = () => ({
      name: 'n',
      startTime: 100,
      endTime: 200,
      showOnSupportPortal: false,
      showOnTechnicianPortal: false,
    })

    it('subject, dates and description write back to the announcement', () => {
      const announcement = base()
      const wrapper = mount({ announcement })
      item(wrapper, 'name-input').vm.$emit('update:modelValue', 'Subject')
      item(wrapper, 'start-date-picker').vm.$emit('update:modelValue', 50)
      item(wrapper, 'end-date-picker').vm.$emit('update:modelValue', 300)
      item(wrapper, 'description-input').vm.$emit('update:modelValue', '<p>d</p>')
      expect(announcement).toMatchObject({
        name: 'Subject',
        startTime: 50,
        endTime: 300,
        announcementDescription: '<p>d</p>',
      })
      const [start, end] = wrapper.findAllComponents({ name: 'FlotoDatePicker' })
      start.vm.$emit('update:modelValue', 10)
      end.vm.$emit('update:modelValue', 400)
      wrapper.findComponent({ name: 'FlotoRichEditor' }).vm.$emit('update:modelValue', 'rich')
      expect(announcement).toMatchObject({
        startTime: 10,
        endTime: 400,
        announcementDescription: 'rich',
      })
    })

    it('duration mode replaces the date range with an estimated time picker', () => {
      const announcement = { name: 'n', duration: 1, durationUnit: 'hours' }
      const wrapper = mount({ announcement, allowDuration: true })
      expect(item(wrapper, 'start-date-picker')).toBeUndefined()
      const picker = wrapper.findComponent({ name: 'FlotoEstimatedTimePicker' })
      picker.vm.$emit('update:modelValue', 5)
      picker.vm.$emit('update:timeUnit', 'days')
      expect(announcement).toMatchObject({ duration: 5, durationUnit: 'days' })
    })

    it('company picker appears only for MSP and writes company ids', async () => {
      const announcement = base()
      const wrapper = mount({ announcement })
      expect(item(wrapper, 'company-picker')).toBeUndefined()
      h.msp.value = true
      await wrapper.vm.$nextTick()
      wrapper.findComponent({ name: 'CompanyPicker' }).vm.$emit('update:modelValue', [1, 2])
      expect(announcement.sPortalCompanyIds).toEqual([1, 2])
    })

    it('support portal switch reveals permission picker and group picker for requester_group', async () => {
      const announcement = base()
      const wrapper = mount({ announcement })
      expect(item(wrapper, 'support-portal-permissio-picker')).toBeUndefined()
      item(wrapper, 'show-on-support-portal')
        .findComponent({ name: 'MSwitch' })
        .vm.$emit('change', true)
      await wrapper.vm.$nextTick()
      const perm = item(wrapper, 'support-portal-permissio-picker')
      expect(perm).toBeDefined()
      expect(item(wrapper, 'requester-group-picker')).toBeUndefined()
      perm
        .findComponent({ name: 'FlotoDropdownPicker' })
        .vm.$emit('update:modelValue', 'requester_group')
      await wrapper.vm.$nextTick()
      expect(announcement.supportPortalPermission).toBe('requester_group')
      item(wrapper, 'requester-group-picker')
        .findComponent({ name: 'FlotoRequesterGroupPicker' })
        .vm.$emit('update:modelValue', [7])
      expect(announcement.requesterGroups).toEqual([7])
      item(wrapper, 'support-portal-permissio-picker').vm.$emit(
        'update:modelValue',
        'all_requester_user'
      )
      item(wrapper, 'requester-group-picker')?.vm.$emit('update:modelValue', [8])
      expect(announcement.requesterGroups).toEqual([8])
    })

    it('technician portal switch reveals permission picker and group picker for technician_group', async () => {
      const announcement = base()
      const wrapper = mount({ announcement })
      item(wrapper, 'show-on-tech-portal')
        .findComponent({ name: 'MSwitch' })
        .vm.$emit('change', true)
      await wrapper.vm.$nextTick()
      expect(announcement.showOnTechnicianPortal).toBe(true)
      const perm = item(wrapper, 'tech-portal-permission-picker')
      perm
        .findComponent({ name: 'FlotoDropdownPicker' })
        .vm.$emit('update:modelValue', 'technician_group')
      await wrapper.vm.$nextTick()
      expect(announcement.technicianPortalPermission).toBe('technician_group')
      item(wrapper, 'tech-group-picker')
        .findComponent({ name: 'FlotoTechnicianGroupPicker' })
        .vm.$emit('update:modelValue', [3])
      expect(announcement.technicianGroups).toEqual([3])
      item(wrapper, 'tech-group-picker').vm.$emit('update:modelValue', [4])
      expect(announcement.technicianGroups).toEqual([4])
      perm.vm.$emit('update:modelValue', 'all_technician')
      expect(announcement.technicianPortalPermission).toBe('all_technician')
    })
  })
})
