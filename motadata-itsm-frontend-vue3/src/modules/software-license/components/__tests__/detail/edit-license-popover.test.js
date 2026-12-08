import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'
import { nextTick } from 'vue'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))

import EditLicensePopover from '@/modules/software-license/components/detail/edit-license-popover.vue'

const resource = {
  id: 3,
  name: 'LIC-3',
  displayName: 'Office',
  description: 'seats',
  fieldValueDetails: { cf1: 'a', cf2: 'b' },
}
const mountPopover = (props = {}) =>
  shallowMount(EditLicensePopover, { props: { resource, updateApi: vi.fn(), ...props } })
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

describe('EditLicensePopover', () => {
  it('snapshots name and description on open', async () => {
    const wrapper = mountPopover()
    await wrapper.setProps({ open: true })
    expect(state(wrapper).formData).toEqual({ displayName: 'Office', description: 'seats' })
  })

  it('saves the form with only the changed custom fields, in one update', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = mountPopover({ updateApi })
    await wrapper.setProps({ open: true })
    state(wrapper).formData.displayName = 'Office 365'
    await state(wrapper).save({ cf1: 'a', cf2: 'z' })
    expect(updateApi).toHaveBeenCalledWith({
      id: 3,
      displayName: 'Office 365',
      description: 'seats',
      cf2: 'z',
      fieldValueDetails: { cf1: 'a', cf2: 'b' },
    })
  })

  it('offers name and description to the shared search', () => {
    const shell = mountPopover().findComponent({ name: 'DetailEditPopover' })
    expect(shell.props('systemLabels')).toEqual(['name', 'description'])
  })
  it('sends exactly the old drawer request when custom fields are untouched', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = mountPopover({ updateApi })
    await wrapper.setProps({ open: true })
    state(wrapper).formData.description = 'more seats'
    await state(wrapper).save(null)
    expect(updateApi).toHaveBeenCalledWith({ displayName: 'Office', description: 'more seats' })
  })

  it('skips the update when nothing was edited', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = mountPopover({ updateApi })
    await wrapper.setProps({ open: true })
    await state(wrapper).save(null)
    expect(updateApi).not.toHaveBeenCalled()
  })
})

describe('system-field search', () => {
  it('hides every system field the search does not match', () => {
    const wrapper = shallowMount(EditLicensePopover, {
      props: { resource, updateApi: vi.fn() },
      global: { stubs: searchStubs },
    })
    expect(visibleLabels(wrapper)).toEqual(['description'])
  })
})

const fullStubs = {
  DetailEditPopover: {
    name: 'DetailEditPopover',
    inheritAttrs: false,
    props: ['open'],
    template: `<div><slot name="system" :matches="() => true" /><slot name="custom" search-query="seat" :update-fn="() => 1" /></div>`,
  },
  FlotoFormItem: {
    name: 'FlotoFormItem',
    inheritAttrs: false,
    props: ['label', 'rules', 'type', 'rows', 'modelValue'],
    template: '<i class="fi" />',
  },
  AdditionalInfo: {
    name: 'AdditionalInfo',
    inheritAttrs: false,
    props: ['moduleName', 'searchQuery'],
    template: '<i class="additional" />',
  },
}

describe('rendered form', () => {
  async function mountFull() {
    const wrapper = shallowMount(EditLicensePopover, {
      props: { resource, updateApi: vi.fn(), moduleName: 'software_license' },
      global: { stubs: fullStubs },
    })
    await wrapper.setProps({ open: true })
    return wrapper
  }

  it('requires a name and offers description as a 5-row textarea', async () => {
    const [name, description] = (await mountFull()).findAllComponents({ name: 'FlotoFormItem' })
    expect(name.props('rules')).toBe('required')
    expect(description.props()).toMatchObject({ type: 'textarea', rows: 5 })
  })

  it('writes edits from both inputs into the form snapshot', async () => {
    const wrapper = await mountFull()
    const [name, description] = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    name.vm.$emit('update:modelValue', 'Office 365')
    description.vm.$emit('update:modelValue', 'more seats')
    await nextTick()
    expect(state(wrapper).formData).toEqual({
      displayName: 'Office 365',
      description: 'more seats',
    })
  })

  it('renders the custom fields with the search while open and drops them on close', async () => {
    const wrapper = await mountFull()
    expect(wrapper.findComponent({ name: 'AdditionalInfo' }).props()).toMatchObject({
      moduleName: 'software_license',
      searchQuery: 'seat',
    })
    await wrapper.setProps({ open: false })
    expect(wrapper.findComponent({ name: 'AdditionalInfo' }).exists()).toBe(false)
  })

  it('asks the parent to close when the shell closes', async () => {
    const wrapper = await mountFull()
    wrapper.findComponent({ name: 'DetailEditPopover' }).vm.$emit('update:open', false)
    expect(wrapper.emitted('update:open')).toEqual([[false]])
  })
})
