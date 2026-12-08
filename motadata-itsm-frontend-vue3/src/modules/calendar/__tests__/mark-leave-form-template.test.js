import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { nextTick } from 'vue'

// Covers the field wiring and the delegation section, which stay unrendered
// under the shallowMount used in components.test.js.

const authUser = vi.hoisted(() => ({ current: null }))
const technicians = vi.hoisted(() => ({ current: null }))

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@state/auth/helpers', async () => {
  const { ref } = await import('vue')
  authUser.current = ref({ id: 7, superAdminRole: true })
  return { useAuthComputed: () => ({ user: authUser.current }) }
})
vi.mock('@state/technician/helpers', async () => {
  const { ref } = await import('vue')
  technicians.current = ref([
    { id: 7, managerId: 0 },
    { id: 8, managerId: 7 },
  ])
  return { useTechnicianComputed: () => ({ technicianOptions: technicians.current }) }
})
vi.mock('@state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: { value: ['request', 'change'] } }),
}))
vi.mock('@constants', () => ({ default: { REQUEST: 'request', CHANGE: 'change' } }))
vi.mock('@utils/id', () => ({ generateId: () => 'guid-1' }))
vi.mock('@components/data-picker/leave-type-picker.vue', () => ({
  default: {
    name: 'LeaveTypePicker',
    props: ['modelValue', 'multiple'],
    emits: ['update:modelValue'],
    template: '<div class="leave-type" />',
  },
}))

import MarkLeaveForm from '../components/mark-leave-form.vue'

const ME = 7
const MY_REPORT = 8

const picker = (name, extraProps = []) => ({
  name,
  props: ['modelValue', 'disabled', 'visibleOptionsKeys', 'options', ...extraProps],
  emits: ['update:modelValue'],
  template: `<div class="${name}" />`,
})

const stubs = {
  MRow: { name: 'MRow', template: '<div><slot /></div>' },
  MCol: { name: 'MCol', template: '<div><slot /></div>' },
  FlotoFormItem: {
    name: 'FlotoFormItem',
    props: ['modelValue', 'label', 'rules', 'vid'],
    emits: ['update:modelValue'],
    template: '<div class="form-item"><slot /></div>',
  },
  MInput: picker('MInput'),
  MSwitch: {
    name: 'MSwitch',
    props: ['checked', 'disabled'],
    emits: ['update:checked'],
    template: '<button class="switch" />',
  },
  FlotoDatePicker: picker('FlotoDatePicker', ['minDate', 'maxDate']),
  FlotoDropdownPicker: picker('FlotoDropdownPicker'),
  FlotoTechnicianPicker: picker('FlotoTechnicianPicker', ['groupId']),
  FlotoTechnicianGroupPicker: picker('FlotoTechnicianGroupPicker'),
}

const baseForm = {
  technicianId: ME,
  leaveTypeId: 2,
  startDate: 1000,
  endDate: 2000,
  remarks: '',
  enableDelegation: false,
}

const mountForm = (formData = {}, extra = {}) => {
  const resetForm = vi.fn()
  const wrapper = mount(MarkLeaveForm, {
    props: { formData: { ...baseForm, ...formData }, resetForm, ...extra },
    global: { stubs },
  })
  return { wrapper, resetForm }
}

const byId = (wrapper, id) => wrapper.find(`#${id}`)

beforeEach(() => {
  setActivePinia(createPinia())
  vi.clearAllMocks()
  authUser.current.value = { id: ME, superAdminRole: true }
  technicians.current.value = [
    { id: ME, managerId: 0 },
    { id: MY_REPORT, managerId: ME },
  ]
})

describe('MarkLeaveForm — core fields', () => {
  it('renders the technician, leave type, date and remarks fields', () => {
    const { wrapper } = mountForm()
    expect(byId(wrapper, 'technician-picker').exists()).toBe(true)
    expect(byId(wrapper, 'leave-type-picker').exists()).toBe(true)
    expect(byId(wrapper, 'start-date-picker').exists()).toBe(true)
    expect(byId(wrapper, 'end-date-picker').exists()).toBe(true)
    expect(byId(wrapper, 'remarks-input').exists()).toBe(true)
  })

  it('limits the technician picker to the ids the user may mark leave for', () => {
    const { wrapper } = mountForm()
    expect(
      wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).props('visibleOptionsKeys')
    ).toEqual([ME, MY_REPORT])
  })

  it('leaves the technician editable on a new leave', () => {
    const { wrapper } = mountForm()
    expect(wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).props('disabled')).toBe(false)
  })

  it('locks the technician once the leave has been saved', () => {
    const { wrapper } = mountForm({ id: 11 })
    expect(wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).props('disabled')).toBe(true)
  })

  it('locks the technician when the parent says so', () => {
    const { wrapper } = mountForm({}, { technicianIsDisabled: true })
    expect(wrapper.findComponent({ name: 'FlotoTechnicianPicker' }).props('disabled')).toBe(true)
  })

  it('bounds each leave date by the other', () => {
    const { wrapper } = mountForm()
    const [start, end] = wrapper.findAllComponents({ name: 'FlotoDatePicker' })
    expect(start.props('maxDate')).toBe(2000)
    expect(end.props('minDate')).toBe(1000)
  })
})

describe('MarkLeaveForm — delegation toggle', () => {
  it('offers the toggle to a user allowed to delegate', () => {
    const { wrapper } = mountForm()
    expect(byId(wrapper, 'enable-work-delegation').exists()).toBe(true)
  })

  it('hides the toggle from a user not allowed to delegate', () => {
    authUser.current.value = { id: ME, superAdminRole: false }
    const { wrapper } = mountForm()
    expect(byId(wrapper, 'enable-work-delegation').exists()).toBe(false)
  })

  it('leaves the toggle enabled for a super admin', () => {
    const { wrapper } = mountForm()
    expect(wrapper.findComponent({ name: 'MSwitch' }).props('disabled')).toBe(false)
  })

  it('disables the toggle for a user who may not delegate work', () => {
    // an existing delegated leave still shows the toggle, but read-only
    authUser.current.value = { id: ME, superAdminRole: false, allowDelegateApproval: true }
    const { wrapper } = mountForm({ id: 11, enableDelegation: true })
    expect(wrapper.findComponent({ name: 'MSwitch' }).props('disabled')).toBe(true)
  })
})

describe('MarkLeaveForm — delegation section', () => {
  const delegated = (over = {}) =>
    mountForm({
      enableDelegation: true,
      delegationStartDate: 1000,
      delegationEndDate: 2000,
      workDelegationGroupId: 4,
      workDelegatedTo: MY_REPORT,
      delegatedWorkModels: ['request'],
      ...over,
    })

  it('stays collapsed while delegation is off', () => {
    const { wrapper } = mountForm()
    expect(byId(wrapper, 'assignee').exists()).toBe(false)
    expect(byId(wrapper, 'delegate-start-date-picker').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('delegate_to')
  })

  it('reveals every delegation field once delegation is on', () => {
    const { wrapper } = delegated()
    expect(wrapper.text()).toContain('delegate_to')
    expect(byId(wrapper, 'technician-group').exists()).toBe(true)
    expect(byId(wrapper, 'assignee').exists()).toBe(true)
    expect(byId(wrapper, 'delegate-start-date-picker').exists()).toBe(true)
    expect(byId(wrapper, 'delegate-end-date-picker').exists()).toBe(true)
  })

  it('excludes the leave technician from the delegate-to options', () => {
    const { wrapper } = delegated()
    const assignee = wrapper.findAllComponents({ name: 'FlotoTechnicianPicker' })[1]
    expect(assignee.props('visibleOptionsKeys')).toEqual([MY_REPORT])
  })

  it('scopes the delegate-to picker to the chosen group', () => {
    const { wrapper } = delegated()
    const assignee = wrapper.findAllComponents({ name: 'FlotoTechnicianPicker' })[1]
    expect(assignee.props('groupId')).toBe(4)
  })

  it('keeps the delegation window inside the leave window', () => {
    const { wrapper } = delegated()
    const [, , delStart, delEnd] = wrapper.findAllComponents({ name: 'FlotoDatePicker' })
    expect(delStart.props('minDate')).toBe(1000)
    expect(delStart.props('maxDate')).toBe(2000)
    expect(delEnd.props('minDate')).toBe(1000)
    expect(delEnd.props('maxDate')).toBe(2000)
  })

  it('offers only the licensed modules as delegable work', () => {
    const { wrapper } = delegated()
    expect(
      wrapper
        .findComponent({ name: 'FlotoDropdownPicker' })
        .props('options')
        .map((m) => m.key)
    ).toEqual(['request', 'change'])
  })

  it('disables every delegation control for a user without the permission', () => {
    authUser.current.value = { id: ME, superAdminRole: false, allowDelegateApproval: true }
    const { wrapper } = delegated({ id: 11 })
    const disabled = (name) =>
      wrapper.findAllComponents({ name }).every((c) => c.props('disabled') === true)
    expect(disabled('FlotoDropdownPicker')).toBe(true)
    const dates = wrapper.findAllComponents({ name: 'FlotoDatePicker' }).slice(2)
    expect(dates.every((d) => d.props('disabled') === true)).toBe(true)
  })
})

describe('MarkLeaveForm — field write-back', () => {
  // every field binds v-model straight onto the formData prop object
  const mountWith = (formData = {}) => {
    const data = { ...baseForm, ...formData }
    const wrapper = mount(MarkLeaveForm, {
      props: { formData: data, resetForm: vi.fn() },
      global: { stubs },
    })
    return { wrapper, data }
  }

  it('records the chosen technician', async () => {
    const { wrapper, data } = mountWith()
    await wrapper
      .findComponent({ name: 'FlotoTechnicianPicker' })
      .vm.$emit('update:modelValue', MY_REPORT)
    expect(data.technicianId).toBe(MY_REPORT)
  })

  it('records the chosen leave type', async () => {
    const { wrapper, data } = mountWith()
    await wrapper.findComponent({ name: 'LeaveTypePicker' }).vm.$emit('update:modelValue', 9)
    expect(data.leaveTypeId).toBe(9)
  })

  it('records both leave dates', async () => {
    const { wrapper, data } = mountWith()
    const [start, end] = wrapper.findAllComponents({ name: 'FlotoDatePicker' })
    await start.vm.$emit('update:modelValue', 1500)
    await end.vm.$emit('update:modelValue', 2500)
    expect(data.startDate).toBe(1500)
    expect(data.endDate).toBe(2500)
  })

  it('records the remarks', async () => {
    const { wrapper, data } = mountWith()
    await wrapper.findComponent({ name: 'MInput' }).vm.$emit('update:modelValue', 'sick')
    expect(data.remarks).toBe('sick')
  })

  it('records the delegation toggle', async () => {
    const { wrapper, data } = mountWith()
    await wrapper.findComponent({ name: 'MSwitch' }).vm.$emit('update:checked', true)
    expect(data.enableDelegation).toBe(true)
  })

  const delegatedForm = {
    enableDelegation: true,
    delegationStartDate: 1000,
    delegationEndDate: 2000,
    workDelegationGroupId: 4,
    workDelegatedTo: MY_REPORT,
    delegatedWorkModels: ['request'],
  }

  it('records the delegation group', async () => {
    const { wrapper, data } = mountWith(delegatedForm)
    await wrapper
      .findComponent({ name: 'FlotoTechnicianGroupPicker' })
      .vm.$emit('update:modelValue', 12)
    expect(data.workDelegationGroupId).toBe(12)
  })

  it('records the delegate assignee', async () => {
    const { wrapper, data } = mountWith(delegatedForm)
    const assignee = wrapper.findAllComponents({ name: 'FlotoTechnicianPicker' })[1]
    await assignee.vm.$emit('update:modelValue', MY_REPORT)
    expect(data.workDelegatedTo).toBe(MY_REPORT)
  })

  it('records both delegation dates', async () => {
    const { wrapper, data } = mountWith(delegatedForm)
    const [, , delStart, delEnd] = wrapper.findAllComponents({ name: 'FlotoDatePicker' })
    await delStart.vm.$emit('update:modelValue', 1100)
    await delEnd.vm.$emit('update:modelValue', 1900)
    expect(data.delegationStartDate).toBe(1100)
    expect(data.delegationEndDate).toBe(1900)
  })

  it('records the delegated work modules', async () => {
    const { wrapper, data } = mountWith(delegatedForm)
    await wrapper
      .findComponent({ name: 'FlotoDropdownPicker' })
      .vm.$emit('update:modelValue', ['request', 'change'])
    expect(data.delegatedWorkModels).toEqual(['request', 'change'])
  })
})

describe('MarkLeaveForm — date watchers', () => {
  it('moves the delegation start with the leave start while they still match', async () => {
    const { wrapper, resetForm } = mountForm({
      enableDelegation: true,
      delegationStartDate: 1000,
    })
    await wrapper.setProps({
      formData: {
        ...baseForm,
        enableDelegation: true,
        delegationStartDate: 1000,
        startDate: 3000,
      },
    })
    expect(resetForm).toHaveBeenCalledWith(expect.objectContaining({ delegationStartDate: 3000 }))
  })

  it('leaves a deliberately narrowed delegation start alone', async () => {
    const { wrapper, resetForm } = mountForm({
      enableDelegation: true,
      delegationStartDate: 1500,
    })
    await wrapper.setProps({
      formData: {
        ...baseForm,
        enableDelegation: true,
        delegationStartDate: 1500,
        startDate: 1200,
      },
    })
    expect(resetForm.mock.calls[0][0].delegationStartDate).toBe(1500)
  })

  it('clamps a delegation start that falls outside the new leave window', async () => {
    const { wrapper, resetForm } = mountForm({
      enableDelegation: true,
      delegationStartDate: 1500,
    })
    await wrapper.setProps({
      formData: {
        ...baseForm,
        enableDelegation: true,
        delegationStartDate: 1500,
        startDate: 4000,
      },
    })
    expect(resetForm).toHaveBeenCalledWith(expect.objectContaining({ delegationStartDate: 4000 }))
  })

  it('does not touch the delegation window while delegation is off', async () => {
    const { wrapper, resetForm } = mountForm({ delegationStartDate: 1000 })
    await wrapper.setProps({
      formData: { ...baseForm, delegationStartDate: 1000, startDate: 3000 },
    })
    expect(resetForm.mock.calls[0][0].delegationStartDate).toBe(1000)
  })

  it('moves the delegation end with the leave end while they still match', async () => {
    const { wrapper, resetForm } = mountForm({
      enableDelegation: true,
      delegationEndDate: 2000,
    })
    await wrapper.setProps({
      formData: { ...baseForm, enableDelegation: true, delegationEndDate: 2000, endDate: 5000 },
    })
    expect(resetForm).toHaveBeenCalledWith(expect.objectContaining({ delegationEndDate: 5000 }))
  })

  it('clamps a delegation end that overruns the new leave window', async () => {
    const { wrapper, resetForm } = mountForm({
      enableDelegation: true,
      delegationEndDate: 4000,
    })
    await wrapper.setProps({
      formData: { ...baseForm, enableDelegation: true, delegationEndDate: 4000, endDate: 3000 },
    })
    expect(resetForm).toHaveBeenCalledWith(expect.objectContaining({ delegationEndDate: 3000 }))
  })

  it('seeds the delegation window from the leave window when delegation is switched on', async () => {
    const { wrapper, resetForm } = mountForm()
    await wrapper.setProps({ formData: { ...baseForm, enableDelegation: true } })
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({ delegationStartDate: 1000, delegationEndDate: 2000 })
    )
  })

  it('seeds nothing when the leave has no dates yet', async () => {
    const { wrapper, resetForm } = mountForm({ startDate: undefined, endDate: undefined })
    await wrapper.setProps({
      formData: {
        ...baseForm,
        startDate: undefined,
        endDate: undefined,
        enableDelegation: true,
      },
    })
    const payload = resetForm.mock.calls.at(-1)[0]
    expect(payload.delegationStartDate).toBeUndefined()
    expect(payload.delegationEndDate).toBeUndefined()
  })

  it('clears every delegation field when delegation is switched off', async () => {
    const { wrapper, resetForm } = mountForm({
      enableDelegation: true,
      delegationStartDate: 1000,
      delegationEndDate: 2000,
      workDelegatedTo: MY_REPORT,
      workDelegationGroupId: 4,
      delegatedWorkModels: ['request'],
    })
    await wrapper.setProps({
      formData: {
        ...baseForm,
        enableDelegation: false,
        delegationStartDate: 1000,
        delegationEndDate: 2000,
        workDelegatedTo: MY_REPORT,
        workDelegationGroupId: 4,
        delegatedWorkModels: ['request'],
      },
    })
    expect(resetForm).toHaveBeenCalledWith(
      expect.objectContaining({
        delegationStartDate: undefined,
        delegationEndDate: undefined,
        delegatedWorkModels: undefined,
        workDelegatedTo: undefined,
        workDelegationGroupId: undefined,
      })
    )
  })

  it('ignores a re-render that does not actually change the dates', async () => {
    const { wrapper, resetForm } = mountForm()
    await wrapper.setProps({ formData: { ...baseForm } })
    await nextTick()
    expect(resetForm).not.toHaveBeenCalled()
  })
})
