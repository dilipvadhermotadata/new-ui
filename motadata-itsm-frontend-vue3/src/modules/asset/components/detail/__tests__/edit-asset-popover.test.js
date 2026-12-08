import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('../../property/custom-fields-section.vue', () => ({
  default: {
    name: 'CustomFieldsSection',
    props: ['resource', 'moduleName', 'searchQuery', 'isApproval', 'updateApi', 'withActions'],
    template: '<div />',
  },
}))

import EditAssetPopover from '../edit-asset-popover.vue'

const resource = {
  id: 1,
  name: 'AST-1',
  ciName: 'CI-1',
  displayName: 'Laptop',
  ciDisplayName: 'Core CI',
  description: 'd',
  fileAttachments: [],
}
const mountPopover = (props = {}) =>
  shallowMount(EditAssetPopover, {
    props: { resource, moduleName: 'asset_hardware', updateApi: vi.fn(), ...props },
  })
const state = (wrapper) => wrapper.vm.$.setupState
const shell = (wrapper) => wrapper.findComponent({ name: 'DetailEditPopover' })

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

describe('EditAssetPopover', () => {
  it('titles itself with the asset id, or the CI id on CMDB', () => {
    expect(shell(mountPopover()).props('title')).toBe('edit_name')
    expect(state(mountPopover({ moduleName: 'cmdb' })).idLabel).toBe('CI-1')
  })

  it('offers only the fields it renders to the search', () => {
    expect(shell(mountPopover()).props('systemLabels')).toEqual([
      'name',
      'description',
      'attachment',
    ])
    expect(
      shell(mountPopover({ allowAttachments: false, allowedFields: ['name'] })).props(
        'systemLabels'
      )
    ).toEqual(['name'])
  })

  it('saves the rename and the custom-field values in one update', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = mountPopover({ updateApi })
    await wrapper.setProps({ open: true })
    state(wrapper).formData.displayName = 'Laptop 2'
    await state(wrapper).save({ 44: 'blue' })
    expect(updateApi).toHaveBeenCalledTimes(1)
    expect(updateApi).toHaveBeenCalledWith({
      displayName: 'Laptop 2',
      ciDisplayName: 'Core CI',
      description: 'd',
      fileAttachments: [],
      44: 'blue',
    })
  })
  it('sends exactly the old rename request when custom fields are untouched', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = mountPopover({ updateApi })
    await wrapper.setProps({ open: true })
    state(wrapper).formData.displayName = 'Laptop 2'
    await state(wrapper).save(null)
    expect(updateApi).toHaveBeenCalledWith({
      displayName: 'Laptop 2',
      ciDisplayName: 'Core CI',
      description: 'd',
      fileAttachments: [],
    })
  })

  // An untouched update would still put the asset into approval when that rule is on.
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
    const wrapper = shallowMount(EditAssetPopover, {
      props: { resource, moduleName: 'asset_hardware', updateApi: vi.fn() },
      global: { stubs: searchStubs },
    })
    expect(visibleLabels(wrapper)).toEqual(['description'])
  })
})

// Slot-rendering shell and form controls that can emit, so the v-model and
// upload handlers inside the popover are reachable.
const fullStubs = {
  DetailEditPopover: {
    name: 'DetailEditPopover',
    props: ['open', 'busy', 'title', 'systemLabels', 'customForm', 'save'],
    emits: ['update:open'],
    template: `<div>
      <button class="close" @click="$emit('update:open', false)" />
      <slot name="system" :matches="() => true" />
      <slot name="custom" search-query="blue" :update-fn="() => 'patched'" />
    </div>`,
  },
  FlotoFormItem: {
    props: ['modelValue', 'label'],
    emits: ['update:modelValue'],
    template: `<div class="fi" :data-label="label">
      <button class="fi-set" @click="$emit('update:modelValue', 'edited')" /><slot />
    </div>`,
  },
  FlotoRichEditor: {
    emits: ['update:modelValue'],
    template: `<button class="editor" @click="$emit('update:modelValue', '<p>new</p>')" />`,
  },
  FlotoAttachment: {
    emits: ['update:modelValue', 'upload-start', 'upload-done'],
    template: `<div class="attachment">
      <button class="start" @click="$emit('upload-start')" />
      <button class="done" @click="$emit('upload-done')" />
      <button class="files" @click="$emit('update:modelValue', [{ id: 9 }])" />
    </div>`,
  },
}
const mountFull = (props = {}) =>
  shallowMount(EditAssetPopover, {
    props: { resource, moduleName: 'asset_hardware', updateApi: vi.fn(), ...props },
    global: { stubs: fullStubs },
  })

describe('edit form wiring', () => {
  it('re-emits the shell open state so the host can close it', async () => {
    const wrapper = mountFull({ open: true })
    await wrapper.find('.close').trigger('click')
    expect(wrapper.emitted('update:open')).toEqual([[false]])
  })

  it('edits the display name on assets and saves it', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = mountFull({ updateApi })
    await wrapper.setProps({ open: true })
    await wrapper.find('.fi-set').trigger('click')
    await state(wrapper).save(null)
    expect(updateApi).toHaveBeenCalledWith(expect.objectContaining({ displayName: 'edited' }))
  })

  it('edits the CI display name on CMDB and saves it', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = mountFull({ moduleName: 'cmdb', updateApi, open: true })
    await wrapper.find('.fi-set').trigger('click')
    await state(wrapper).save(null)
    expect(updateApi).toHaveBeenCalledWith(expect.objectContaining({ ciDisplayName: 'edited' }))
  })

  it('writes the rich editor and attachment values into the update', async () => {
    const updateApi = vi.fn().mockResolvedValue({})
    const wrapper = mountFull({ updateApi, open: true })
    await wrapper.find('.editor').trigger('click')
    await wrapper.find('.files').trigger('click')
    await state(wrapper).save(null)
    expect(updateApi).toHaveBeenCalledWith(
      expect.objectContaining({ description: '<p>new</p>', fileAttachments: [{ id: 9 }] })
    )
  })

  it('keeps the shell busy while an attachment uploads', async () => {
    const wrapper = mountFull({ open: true })
    expect(shell(wrapper).props('busy')).toBe(false)
    await wrapper.find('.start').trigger('click')
    expect(shell(wrapper).props('busy')).toBe(true)
    await wrapper.find('.done').trigger('click')
    expect(shell(wrapper).props('busy')).toBe(false)
  })

  it('renders the custom fields only while open, with the shell search and update fn', async () => {
    const wrapper = mountFull({ isApproval: true })
    const section = () => wrapper.findComponent({ name: 'CustomFieldsSection' })
    expect(section().exists()).toBe(false)
    await wrapper.setProps({ open: true })
    expect(section().props()).toMatchObject({
      moduleName: 'asset_hardware',
      searchQuery: 'blue',
      isApproval: true,
      withActions: false,
    })
    expect(section().props('updateApi')()).toBe('patched')
  })
})
