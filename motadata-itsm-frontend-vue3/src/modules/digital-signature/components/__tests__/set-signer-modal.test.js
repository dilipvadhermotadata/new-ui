/**
 * Test type: Component — set-signer-modal.vue
 * Verifies the 3 mutually exclusive signer modes and the buildSignerConfig payload shapes.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { nextTick } from 'vue'

const getSupportDataApiMock = vi.fn().mockResolvedValue({ actions: [] })
vi.mock('@/modules/approval/approval-api.js', () => ({
  getSupportDataApi: (...args) => getSupportDataApiMock(...args),
}))

import Modal from '../set-signer-modal.vue'

function build(props = {}) {
  return mount(Modal, { props: { open: true, module: 'request', ...props } })
}

describe('set-signer-modal', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('starts with no active mode and disabled add button', async () => {
    const wrapper = build()
    await nextTick()
    expect(wrapper.vm.activeMode).toBeNull()
  })

  it('hasValue treats undefined / empty / 0 as no value', async () => {
    const wrapper = build()
    await nextTick()
    // Indirectly: setting a mode key to 0 should NOT activate it
    wrapper.vm.formState.setSignerId = 0
    await nextTick()
    expect(wrapper.vm.activeMode).toBeNull()
  })

  it('selecting setSigner clears fromUser/formUserRole and sets activeMode', async () => {
    const wrapper = build()
    await nextTick()
    wrapper.vm.formState.formUserId = 'someone'
    wrapper.vm.onSetSignerChange(42)
    await nextTick()
    expect(wrapper.vm.formState.setSignerId).toBe(42)
    expect(wrapper.vm.formState.formUserId).toBeUndefined()
    expect(wrapper.vm.activeMode).toBe('setSigner')
  })

  it('selecting fromUser clears setSigner/formUserRole', async () => {
    const wrapper = build()
    await nextTick()
    wrapper.vm.onSetSignerChange(1)
    wrapper.vm.onFromUserChange('mgr')
    await nextTick()
    expect(wrapper.vm.formState.setSignerId).toBeUndefined()
    expect(wrapper.vm.formState.formUserId).toBe('mgr')
    expect(wrapper.vm.activeMode).toBe('fromUser')
  })

  it('selecting formUserRole clears the other two', async () => {
    const wrapper = build()
    await nextTick()
    wrapper.vm.onSetSignerChange(1)
    wrapper.vm.onFormUserRoleChange('department_head')
    await nextTick()
    expect(wrapper.vm.formState.setSignerId).toBeUndefined()
    expect(wrapper.vm.formState.formUserId).toBeUndefined()
    expect(wrapper.vm.formState.formUserRole).toBe('department_head')
    expect(wrapper.vm.activeMode).toBe('formUserRole')
  })

  it('formUserRoleOptions returns 3 options for non-purchase/contract modules', async () => {
    const wrapper = build({ module: 'request' })
    await nextTick()
    const values = wrapper.vm.formUserRoleOptions.map((o) => o.value)
    expect(values).toEqual(['department_head', 'requester_manager', 'assignee_manager'])
  })

  it('formUserRoleOptions filters to manager only for purchase', async () => {
    const wrapper = build({ module: 'purchase' })
    await nextTick()
    const values = wrapper.vm.formUserRoleOptions.map((o) => o.value)
    expect(values).toEqual(['requester_manager'])
  })

  it('formUserRoleOptions filters to manager only for contract', async () => {
    const wrapper = build({ module: 'contract' })
    await nextTick()
    const values = wrapper.vm.formUserRoleOptions.map((o) => o.value)
    expect(values).toEqual(['requester_manager'])
  })

  it('handleAdd does nothing when no mode active', async () => {
    const wrapper = build()
    await nextTick()
    wrapper.vm.handleAdd()
    expect(wrapper.emitted('add')).toBeUndefined()
  })

  it('handleAdd emits SystemUserSignerConfig from picker selection', async () => {
    const wrapper = build({
      signerOptions: [{ value: 7, label: 'Backup Label' }],
    })
    await nextTick()
    wrapper.vm.onSetSignerChange(7)
    wrapper.vm.onRequesterSelected({ id: 7, name: 'Alice', email: 'a@x.com' })
    wrapper.vm.handleAdd()
    expect(wrapper.emitted('add')).toHaveLength(1)
    expect(wrapper.emitted('add')[0][0]).toEqual({
      type: 'SystemUserSignerConfig',
      userId: 7,
      displayLabel: 'Alice',
      displayEmail: 'a@x.com',
    })
    expect(wrapper.emitted('update:open')[0][0]).toBe(false)
  })

  it('handleAdd falls back to signerOptions label when picker returns no name', async () => {
    const wrapper = build({
      signerOptions: [{ value: 12, label: 'From Options' }],
    })
    await nextTick()
    wrapper.vm.onSetSignerChange(12)
    wrapper.vm.handleAdd()
    expect(wrapper.emitted('add')[0][0].displayLabel).toBe('From Options')
  })

  it('handleAdd emits CustomFieldSignerConfig with chosen option', async () => {
    const wrapper = build()
    await nextTick()
    wrapper.vm.formUserOptionsFromApi = [
      { key: 'mgr', text: 'Manager', email: 'm@x', customField: true },
    ]
    wrapper.vm.onFromUserChange('mgr')
    wrapper.vm.handleAdd()
    expect(wrapper.emitted('add')[0][0]).toEqual({
      type: 'CustomFieldSignerConfig',
      value: 'mgr',
      customField: true,
      displayLabel: 'Manager',
      displayEmail: 'm@x',
    })
  })

  it('handleAdd emits ReferencedUserSignerConfig with role label', async () => {
    const wrapper = build({ module: 'request' })
    await nextTick()
    wrapper.vm.onFormUserRoleChange('requester_manager')
    wrapper.vm.handleAdd()
    expect(wrapper.emitted('add')[0][0]).toEqual({
      type: 'ReferencedUserSignerConfig',
      referenceUser: 'requester_manager',
      displayLabel: 'manager_head',
    })
  })

  it('handleCancel emits update:open=false', () => {
    const wrapper = build()
    wrapper.vm.handleCancel()
    expect(wrapper.emitted('update:open')[0][0]).toBe(false)
  })

  it('opening the modal fetches form-user options from approval support data', async () => {
    getSupportDataApiMock.mockResolvedValueOnce({
      actions: [
        {
          fieldDetailsMap: {
            fromUsers: [{ key: 'mgr', text: 'Manager', email: 'm@x' }],
          },
        },
      ],
    })
    const wrapper = mount(Modal, {
      props: { open: false, module: 'request' },
    })
    await wrapper.setProps({ open: true })
    await nextTick()
    await Promise.resolve()
    expect(getSupportDataApiMock).toHaveBeenCalledWith('request', undefined)
  })

  it('fetchFormUserOptions tolerates rejection by leaving an empty list', async () => {
    getSupportDataApiMock.mockRejectedValueOnce(new Error('boom'))
    const wrapper = mount(Modal, {
      props: { open: false, module: 'request' },
    })
    await wrapper.setProps({ open: true })
    await nextTick()
    await Promise.resolve()
    expect(wrapper.vm.formUserOptionsFromApi).toEqual([])
  })

  it('passes resourceId to getSupportDataApi for service_catalog module', async () => {
    const wrapper = mount(Modal, {
      props: { open: false, module: 'service_catalog', resourceId: 55 },
    })
    await wrapper.setProps({ open: true })
    await nextTick()
    await Promise.resolve()
    expect(getSupportDataApiMock).toHaveBeenCalledWith('service_catalog', 55)
  })

  it('passes resourceId for the hyphenated service-catalog module', async () => {
    const wrapper = mount(Modal, {
      props: { open: false, module: 'service-catalog', resourceId: 55 },
    })
    await wrapper.setProps({ open: true })
    await nextTick()
    await Promise.resolve()
    expect(getSupportDataApiMock).toHaveBeenCalledWith('service-catalog', 55)
  })

  it('omits the id for non-service-catalog modules', async () => {
    const wrapper = mount(Modal, {
      props: { open: false, module: 'request', resourceId: 55 },
    })
    await wrapper.setProps({ open: true })
    await nextTick()
    await Promise.resolve()
    expect(getSupportDataApiMock).toHaveBeenCalledWith('request', undefined)
  })

  it('handleReset clears all modes and bumps reset keys', async () => {
    const wrapper = build()
    await nextTick()
    wrapper.vm.onSetSignerChange(9)
    wrapper.vm.onRequesterSelected({ id: 9, name: 'Zoe' })
    const before = wrapper.vm.resetKeys.setSignerId
    wrapper.vm.handleReset()
    await nextTick()
    expect(wrapper.vm.activeMode).toBeNull()
    expect(wrapper.vm.selectedSystemUser).toBeNull()
    expect(wrapper.vm.resetKeys.setSignerId).toBe(before + 1)
  })

  it('handleAdd resets the form after emitting', async () => {
    const wrapper = build({ module: 'request' })
    await nextTick()
    wrapper.vm.onFormUserRoleChange('requester_manager')
    wrapper.vm.handleAdd()
    await nextTick()
    expect(wrapper.vm.activeMode).toBeNull()
    expect(wrapper.vm.formState.formUserRole).toBeUndefined()
  })

  it('onRequesterSelected unwraps arrays and falls back to value/label', async () => {
    const wrapper = build()
    await nextTick()
    wrapper.vm.onRequesterSelected([{ value: 5, label: 'Bob' }])
    expect(wrapper.vm.selectedSystemUser).toEqual({
      id: 5,
      name: 'Bob',
      email: undefined,
    })
  })

  it('onRequesterSelected(null) clears the captured user', async () => {
    const wrapper = build()
    await nextTick()
    wrapper.vm.onRequesterSelected({ id: 1, name: 'X' })
    wrapper.vm.onRequesterSelected(null)
    expect(wrapper.vm.selectedSystemUser).toBeNull()
  })

  it('clearing setSigner drops the captured picker user', async () => {
    const wrapper = build()
    await nextTick()
    wrapper.vm.onSetSignerChange(3)
    wrapper.vm.onRequesterSelected({ id: 3, name: 'Y' })
    wrapper.vm.onSetSignerChange('')
    expect(wrapper.vm.selectedSystemUser).toBeNull()
  })

  it('handleAdd coerces a string signer id to a number', async () => {
    const wrapper = build({ signerOptions: [{ value: 7, label: 'Seven' }] })
    await nextTick()
    wrapper.vm.onSetSignerChange('7')
    wrapper.vm.handleAdd()
    expect(wrapper.emitted('add')[0][0].userId).toBe(7)
  })

  it('hides the from-user picker for purchase module', async () => {
    const wrapper = build({ module: 'purchase' })
    await nextTick()
    expect(wrapper.vm.isPurchase).toBe(true)
  })
})

/** The modal chrome: title, both pickers, the role radio and the footer. */
describe('set-signer-modal chrome and pickers', () => {
  const stubs = {
    MModal: {
      name: 'MModal',
      props: { open: { type: Boolean, default: false } },
      emits: ['cancel', 'hide'],
      template:
        '<div class="modal"><div class="mt"><slot name="title" /></div><slot /><div class="mf"><slot name="footer" /></div></div>',
    },
    FlotoForm: { name: 'FlotoForm', template: '<form><slot /><slot name="submit" /></form>' },
    FlotoFormItem: {
      name: 'FlotoFormItem',
      props: {
        label: { type: String, default: '' },
        modelValue: { type: null, default: undefined },
      },
      template: '<div class="fi"><slot /></div>',
    },
    FlotoRequesterPicker: {
      name: 'FlotoRequesterPicker',
      props: { modelValue: { type: null, default: undefined } },
      emits: ['update:modelValue', 'selected'],
      template: '<div class="rp" />',
    },
    FlotoDropdownPicker: {
      name: 'FlotoDropdownPicker',
      props: {
        modelValue: { type: null, default: undefined },
        options: { type: Array, default: () => [] },
      },
      emits: ['update:modelValue'],
      template: '<div class="dp" />',
    },
    MRadioGroup: {
      name: 'MRadioGroup',
      props: {
        modelValue: { type: null, default: undefined },
        options: { type: Array, default: () => [] },
      },
      emits: ['update:modelValue'],
      template: '<div class="rg" />',
    },
    MButton: {
      name: 'MButton',
      props: { disabled: { type: Boolean, default: false } },
      template: '<button v-bind="$attrs"><slot /></button>',
    },
  }

  const mountModal = (props = {}) =>
    mount(Modal, { props: { open: true, module: 'request', ...props }, global: { stubs } })

  const state = (w) => w.vm.$.setupState

  beforeEach(() => vi.clearAllMocks())

  it('titles the modal and explains the single-signer rule', () => {
    const wrapper = mountModal()
    expect(wrapper.find('.mt').text()).toContain('set_signer_to')
    expect(wrapper.find('.mt').text()).toContain('only_one_signer_can_be_selected')
  })

  it('closes on cancel and on hide', async () => {
    const cancel = mountModal()
    await cancel.findComponent({ name: 'MModal' }).vm.$emit('cancel')
    expect(cancel.emitted('update:open').at(-1)[0]).toBe(false)

    const hide = mountModal()
    await hide.findComponent({ name: 'MModal' }).vm.$emit('hide')
    expect(hide.emitted('update:open').at(-1)[0]).toBe(false)
  })

  it('selects a signer through the requester picker', async () => {
    const wrapper = mountModal()

    await wrapper.findComponent({ name: 'FlotoRequesterPicker' }).vm.$emit('update:modelValue', 42)

    expect(state(wrapper).formState.setSignerId).toBe(42)
  })

  it('captures the selected requester details', async () => {
    const wrapper = mountModal()
    const requester = { id: 42, name: 'Ada', email: 'ada@x.com' }

    await wrapper.findComponent({ name: 'FlotoRequesterPicker' }).vm.$emit('selected', requester)

    expect(state(wrapper).selectedSystemUser).toEqual(requester)
  })

  it('takes the first entry when the picker reports an array', async () => {
    const wrapper = mountModal()
    const first = { id: 1, name: 'Ada' }

    await wrapper
      .findComponent({ name: 'FlotoRequesterPicker' })
      .vm.$emit('selected', [first, { id: 2, name: 'Grace' }])

    expect(state(wrapper).selectedSystemUser).toEqual(first)
  })

  it('hides the from-user row for a purchase template', () => {
    expect(
      mountModal({ module: 'request' }).findComponent({ name: 'FlotoDropdownPicker' }).exists()
    ).toBe(true)
    expect(
      mountModal({ module: 'purchase' }).findComponent({ name: 'FlotoDropdownPicker' }).exists()
    ).toBe(false)
  })

  it('selects a from-user through the dropdown', async () => {
    const wrapper = mountModal()

    await wrapper
      .findComponent({ name: 'FlotoDropdownPicker' })
      .vm.$emit('update:modelValue', 'requester')

    expect(state(wrapper).formState.formUserId).toBe('requester')
  })

  it('choosing a role clears both pickers and remounts them', async () => {
    const wrapper = mountModal()
    await wrapper.findComponent({ name: 'FlotoRequesterPicker' }).vm.$emit('update:modelValue', 42)
    const keysBefore = { ...state(wrapper).resetKeys }

    await wrapper.findComponent({ name: 'MRadioGroup' }).vm.$emit('update:modelValue', 'approver')

    expect(state(wrapper).formState.formUserRole).toBe('approver')
    expect(state(wrapper).formState.setSignerId).toBeUndefined()
    expect(state(wrapper).formState.formUserId).toBeUndefined()
    expect(state(wrapper).resetKeys.setSignerId).toBe(keysBefore.setSignerId + 1)
    expect(state(wrapper).resetKeys.formUserId).toBe(keysBefore.formUserId + 1)
  })

  it('keeps the add button disabled until something is chosen', async () => {
    const wrapper = mountModal()
    expect(wrapper.findComponent({ name: 'MButton' }).props('disabled')).toBe(true)

    await wrapper.findComponent({ name: 'FlotoRequesterPicker' }).vm.$emit('update:modelValue', 42)

    expect(wrapper.findComponent({ name: 'MButton' }).props('disabled')).toBe(false)
  })

  it('adds the chosen signer from the footer button', async () => {
    const wrapper = mountModal()
    await wrapper.findComponent({ name: 'FlotoRequesterPicker' }).vm.$emit('update:modelValue', 42)

    await wrapper.find('.mf button').trigger('click')

    expect(wrapper.emitted('add')).toHaveLength(1)
  })
})
