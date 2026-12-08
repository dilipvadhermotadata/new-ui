import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

import EditContractPopover from '../edit-contract-popover.vue'

const baseResource = {
  id: 7,
  name: 'AMC 2026',
  displayName: 'AMC 2026',
  description: '<p>terms</p>',
  fileAttachments: [{ id: 1 }],
  contractNumber: 'C-001',
  parentId: 3,
  maintainceCost: 1200,
  currencyId: 2,
  activationStartTime: 100,
  activationEndTime: 200,
  // Never editable here — must not survive the pick.
  contractStatus: 'active',
  vendorId: 9,
  fieldValueDetails: { cf1: 'a', cf2: 'b' },
}

function mountDrawer(props = {}) {
  return shallowMount(EditContractPopover, {
    props: {
      open: false,
      resource: baseResource,
      updateApi: vi.fn().mockResolvedValue({}),
      ...props,
    },
  })
}

const state = (wrapper) => wrapper.vm.$.setupState

// Renders #system as if the user searched "description". FlotoFormItem is
// renderless like the real one (vee-validate Field), so only a wrapper can hide it.
const searchStubs = {
  DetailEditPopover: {
    name: 'DetailEditPopover',
    template: `<div><slot name="system" :matches="(label) => label === 'description'" /></div>`,
  },
  FlotoFormItem: {
    props: ['label'],
    template: '<i class="fi" :data-label="label" /><slot />',
  },
}
const visibleLabels = (wrapper) =>
  wrapper
    .findAll('.fi')
    .filter((w) => w.isVisible())
    .map((w) => w.attributes('data-label'))

describe('EditContractPopover — form snapshot', () => {
  it('stays empty until the popover opens', () => {
    expect(state(mountDrawer()).formData).toEqual({})
  })

  it('copies only the editable fields off the resource on open', async () => {
    const wrapper = mountDrawer()
    await wrapper.setProps({ open: true })
    expect(state(wrapper).formData).toEqual({
      displayName: 'AMC 2026',
      description: '<p>terms</p>',
      fileAttachments: [{ id: 1 }],
      contractNumber: 'C-001',
      parentId: 3,
      maintainceCost: 1200,
      currencyId: 2,
      activationStartTime: 100,
      activationEndTime: 200,
    })
  })

  it('re-snapshots on every open, so a cancelled edit leaves nothing behind', async () => {
    const wrapper = mountDrawer()
    await wrapper.setProps({ open: true })
    state(wrapper).formData.displayName = 'half-typed'
    await wrapper.setProps({ open: false })
    await wrapper.setProps({ open: true })
    expect(state(wrapper).formData.displayName).toBe('AMC 2026')
  })
})

describe('EditContractPopover — term lock', () => {
  it('leaves the dates editable on a live contract', () => {
    expect(state(mountDrawer()).datesLocked).toBe(false)
  })

  it('locks the dates once the contract has expired', () => {
    const wrapper = mountDrawer({ resource: { ...baseResource, contractStatus: 'expired' } })
    expect(state(wrapper).datesLocked).toBe(true)
  })

  it('locks the dates once the contract has been renewed', () => {
    const wrapper = mountDrawer({ resource: { ...baseResource, renewedStatus: 'renewed' } })
    expect(state(wrapper).datesLocked).toBe(true)
  })
})

describe('EditContractPopover — parent selection', () => {
  it("adopts the parent's vendor, as the create form does", async () => {
    const wrapper = mountDrawer({ open: true })
    state(wrapper).handleParentSelected({ id: 4, vendorId: 42 })
    await nextTick()
    expect(state(wrapper).formData.vendorId).toBe(42)
  })
})

describe('EditContractPopover — save', () => {
  it('merges the form with only the changed custom fields, in one update', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = mountDrawer({ updateApi })
    await wrapper.setProps({ open: true })
    state(wrapper).formData.displayName = 'AMC 2027'

    await state(wrapper).save({ cf1: 'a', cf2: 'z' })
    expect(updateApi).toHaveBeenCalledTimes(1)
    expect(updateApi).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 7,
        displayName: 'AMC 2027',
        contractNumber: 'C-001',
        cf2: 'z',
        fieldValueDetails: { cf1: 'a', cf2: 'b' },
      })
    )
    expect(updateApi.mock.calls[0][0]).not.toHaveProperty('cf1')
  })

  it('hands the shared popover its save, labels and custom form', async () => {
    const wrapper = mountDrawer({ open: true })
    const shell = wrapper.findComponent({ name: 'DetailEditPopover' })
    expect(shell.props('save')).toBe(state(wrapper).save)
    expect(shell.props('systemLabels')).toContain('contract_number')
  })

  it('closing the popover asks the parent to close', async () => {
    const wrapper = mountDrawer({ open: true })
    wrapper.findComponent({ name: 'DetailEditPopover' }).vm.$emit('update:open', false)
    await nextTick()
    expect(wrapper.emitted('update:open').at(-1)).toEqual([false])
  })
  it('skips the update when nothing was edited', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = mountDrawer({ updateApi })
    await wrapper.setProps({ open: true })
    await state(wrapper).save(null)
    expect(updateApi).not.toHaveBeenCalled()
  })

  it('sends exactly the old drawer request when custom fields are untouched', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = mountDrawer({ updateApi })
    await wrapper.setProps({ open: true })
    state(wrapper).formData.displayName = 'AMC 2027'
    await state(wrapper).save(null)
    expect(updateApi).toHaveBeenCalledWith({
      displayName: 'AMC 2027',
      description: '<p>terms</p>',
      fileAttachments: [{ id: 1 }],
      contractNumber: 'C-001',
      parentId: 3,
      maintainceCost: 1200,
      currencyId: 2,
      activationStartTime: 100,
      activationEndTime: 200,
    })
  })
})

describe('system-field search', () => {
  it('hides every system field the search does not match', () => {
    const wrapper = shallowMount(EditContractPopover, {
      props: { resource: baseResource, updateApi: vi.fn() },
      global: { stubs: searchStubs },
    })
    expect(visibleLabels(wrapper)).toEqual(['description'])
  })
})

// Slot-rendering shell plus value-emitting field stubs, so the template's
// bindings can be driven from outside.
const fullStubs = {
  DetailEditPopover: {
    name: 'DetailEditPopover',
    inheritAttrs: false,
    props: ['busy', 'open'],
    template: `<div><slot name="system" :matches="() => true" /><slot name="custom" search-query="warr" :update-fn="() => 1" /></div>`,
  },
  FlotoFormItem: {
    name: 'FlotoFormItem',
    inheritAttrs: false,
    props: ['label', 'rules', 'modelValue'],
    template: '<div class="fi" :data-label="label" :data-rules="rules"><slot /></div>',
  },
  ContractPicker: {
    name: 'ContractPicker',
    inheritAttrs: false,
    props: ['modelValue', 'exludedIds', 'asInput'],
    template: '<i class="parent-picker" />',
  },
  FlotoDatePicker: {
    name: 'FlotoDatePicker',
    inheritAttrs: false,
    props: ['modelValue', 'disabled', 'maxDate', 'minDate', 'showTime', 'endOfDay'],
    template: '<i class="date" />',
  },
  MInputNumber: {
    name: 'MInputNumber',
    inheritAttrs: false,
    props: ['modelValue'],
    template: '<i class="cost" />',
  },
  CurrencyPicker: {
    name: 'CurrencyPicker',
    inheritAttrs: false,
    props: ['modelValue'],
    template: '<i class="cur" />',
  },
  FlotoRichEditor: {
    name: 'FlotoRichEditor',
    inheritAttrs: false,
    props: ['modelValue'],
    template: '<i />',
  },
  FlotoAttachment: {
    name: 'FlotoAttachment',
    inheritAttrs: false,
    props: ['modelValue'],
    template: '<i />',
  },
  AdditionalInfo: {
    name: 'AdditionalInfo',
    inheritAttrs: false,
    props: ['moduleName', 'resource', 'searchQuery', 'updateFn'],
    template: '<i class="additional" />',
  },
}

async function mountFull(props = {}) {
  const wrapper = shallowMount(EditContractPopover, {
    props: { open: false, resource: baseResource, updateApi: vi.fn(), ...props },
    global: { stubs: fullStubs },
  })
  await wrapper.setProps({ open: true })
  return wrapper
}

describe('EditContractPopover — rendered form', () => {
  it('declares validation rules on the name, number and term fields', async () => {
    const wrapper = await mountFull()
    const rules = Object.fromEntries(
      wrapper.findAll('.fi').map((w) => [w.attributes('data-label'), w.attributes('data-rules')])
    )
    expect(rules.name).toBe('required|max:100')
    expect(rules.contract_number).toBe('min:3|max:60|contract_number')
    expect(rules.contract_start_date).toBe('required|nonzero')
    expect(rules.contract_end_date).toBe('required|nonzero')
    expect(rules.cost).toBe('min_value|max_value:999999999999999')
  })

  it('writes each control back into the form snapshot', async () => {
    const wrapper = await mountFull()
    const set = (name, value) =>
      wrapper.findComponent({ name }).vm.$emit('update:modelValue', value)
    set('ContractPicker', 5)
    set('MInputNumber', 99.5)
    set('CurrencyPicker', 8)
    set('FlotoRichEditor', '<p>new</p>')
    set('FlotoAttachment', [{ id: 2 }])
    const [start, end] = wrapper.findAllComponents({ name: 'FlotoDatePicker' })
    start.vm.$emit('update:modelValue', 150)
    end.vm.$emit('update:modelValue', 250)
    await nextTick()
    expect(state(wrapper).formData).toMatchObject({
      parentId: 5,
      maintainceCost: 99.5,
      currencyId: 8,
      description: '<p>new</p>',
      fileAttachments: [{ id: 2 }],
      activationStartTime: 150,
      activationEndTime: 250,
    })
  })

  // FlotoFormItem needs the model too, or its validation never sees the value.
  it('keeps each validated form item in sync with the snapshot', async () => {
    const wrapper = await mountFull()
    const item = (label) =>
      wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((w) => w.props('label') === label)
    item('name').vm.$emit('update:modelValue', 'Renamed')
    item('contract_number').vm.$emit('update:modelValue', 'C-002')
    item('contract_start_date').vm.$emit('update:modelValue', 120)
    item('contract_end_date').vm.$emit('update:modelValue', 220)
    item('cost').vm.$emit('update:modelValue', 5)
    await nextTick()
    expect(state(wrapper).formData).toMatchObject({
      displayName: 'Renamed',
      contractNumber: 'C-002',
      activationStartTime: 120,
      activationEndTime: 220,
      maintainceCost: 5,
    })
  })

  it('bounds each date by the other and excludes the contract from its own parents', async () => {
    const wrapper = await mountFull()
    const [start, end] = wrapper.findAllComponents({ name: 'FlotoDatePicker' })
    expect(start.props('maxDate')).toBe(200)
    expect(end.props('minDate')).toBe(100)
    expect(wrapper.findComponent({ name: 'ContractPicker' }).props('exludedIds')).toEqual([7])
  })

  it('disables both dates on an expired contract', async () => {
    const wrapper = await mountFull({ resource: { ...baseResource, contractStatus: 'expired' } })
    const dates = wrapper.findAllComponents({ name: 'FlotoDatePicker' })
    expect(dates.map((d) => d.props('disabled'))).toEqual([true, true])
  })

  it('adopts the vendor of a picked parent via the picker event', async () => {
    const wrapper = await mountFull()
    wrapper.findComponent({ name: 'ContractPicker' }).vm.$emit('selected', { vendorId: 77 })
    await nextTick()
    expect(state(wrapper).formData.vendorId).toBe(77)
  })

  it('tracks upload progress so the popover can stay busy', async () => {
    const wrapper = await mountFull()
    const upload = wrapper.findComponent({ name: 'FlotoAttachment' })
    upload.vm.$emit('upload-start')
    await nextTick()
    expect(wrapper.findComponent({ name: 'DetailEditPopover' }).props('busy')).toBe(true)
    upload.vm.$emit('upload-done')
    await nextTick()
    expect(wrapper.findComponent({ name: 'DetailEditPopover' }).props('busy')).toBe(false)
  })

  it('passes the custom-field search and updater to AdditionalInfo only while open', async () => {
    const wrapper = await mountFull()
    const info = wrapper.findComponent({ name: 'AdditionalInfo' })
    expect(info.props()).toMatchObject({ moduleName: 'contract', searchQuery: 'warr' })
    await wrapper.setProps({ open: false })
    expect(wrapper.findComponent({ name: 'AdditionalInfo' }).exists()).toBe(false)
  })
})
