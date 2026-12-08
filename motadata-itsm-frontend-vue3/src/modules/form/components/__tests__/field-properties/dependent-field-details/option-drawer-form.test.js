import { vi, describe, it, expect } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@utils/id', () => ({
  generateId: vi.fn(() => 'mock-id'),
}))

vi.mock('@components/inline-edit/inline-edit.vue', () => ({
  default: { template: '<div />', name: 'InlineEdit' },
}))

import { shallowMount } from '@vue/test-utils'
import OptionDrawerForm from '../../../field-properties/dependent-field-details/option-drawer-form.vue'

const apiFn = vi.fn((data) => Promise.resolve(data))

describe('OptionDrawerForm', () => {
  it('renders without errors', () => {
    const wrapper = shallowMount(OptionDrawerForm, {
      props: { apiFn, open: false },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('has default type prop of "option"', () => {
    const wrapper = shallowMount(OptionDrawerForm, { props: { apiFn } })
    expect(wrapper.props('type')).toBe('option')
  })

  it('open prop defaults to false', () => {
    const wrapper = shallowMount(OptionDrawerForm, { props: { apiFn } })
    expect(wrapper.props('open')).toBe(false)
  })

  it('list defaults to empty array', () => {
    const wrapper = shallowMount(OptionDrawerForm, { props: { apiFn } })
    expect(wrapper.vm.$.setupState.list).toEqual([])
  })

  it('addOption defaults to true', () => {
    const wrapper = shallowMount(OptionDrawerForm, { props: { apiFn } })
    expect(wrapper.vm.$.setupState.addOption).toBe(true)
  })

  it('processing defaults to false', () => {
    const wrapper = shallowMount(OptionDrawerForm, { props: { apiFn } })
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('handleAdd adds item to list and sets addOption to false', () => {
    const wrapper = shallowMount(OptionDrawerForm, { props: { apiFn } })
    wrapper.vm.$.setupState.handleAdd('New Option')
    expect(wrapper.vm.$.setupState.list).toContain('New Option')
    expect(wrapper.vm.$.setupState.addOption).toBe(false)
  })

  it('handleRemove removes item from list', () => {
    const wrapper = shallowMount(OptionDrawerForm, { props: { apiFn } })
    wrapper.vm.$.setupState.list = ['opt1', 'opt2']
    wrapper.vm.$.setupState.handleRemove('opt1')
    expect(wrapper.vm.$.setupState.list).not.toContain('opt1')
    expect(wrapper.vm.$.setupState.list).toContain('opt2')
  })

  it('handleUpdate updates item at given index', () => {
    const wrapper = shallowMount(OptionDrawerForm, { props: { apiFn } })
    wrapper.vm.$.setupState.list = ['opt1', 'opt2']
    wrapper.vm.$.setupState.handleUpdate('updated-opt', 1)
    expect(wrapper.vm.$.setupState.list[1]).toBe('updated-opt')
  })

  it('handleDuplicateCheck returns true for duplicates', () => {
    const wrapper = shallowMount(OptionDrawerForm, { props: { apiFn } })
    wrapper.vm.$.setupState.list = ['opt1', 'opt2']
    expect(wrapper.vm.$.setupState.handleDuplicateCheck('opt1', null)).toBe(true)
    expect(wrapper.vm.$.setupState.handleDuplicateCheck('opt3', null)).toBe(false)
  })

  it('hide emits "hide" and resets state', async () => {
    const wrapper = shallowMount(OptionDrawerForm, { props: { apiFn } })
    wrapper.vm.$.setupState.list = ['opt1']
    wrapper.vm.$.setupState.addOption = false
    wrapper.vm.$.setupState.hide()
    expect(wrapper.emitted('hide')).toBeTruthy()
    expect(wrapper.vm.$.setupState.list).toEqual([])
    expect(wrapper.vm.$.setupState.addOption).toBe(true)
  })

  it('onSubmit calls apiFn and emits submit on success', async () => {
    const api = vi.fn((data) => Promise.resolve(data))
    const wrapper = shallowMount(OptionDrawerForm, {
      props: { apiFn: api, open: true },
    })
    wrapper.vm.$.setupState.list = ['Option A']
    await wrapper.vm.$.setupState.onSubmit()
    expect(api).toHaveBeenCalled()
    expect(wrapper.emitted('submit')).toBeTruthy()
  })
})
