import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/utils/popup', () => ({ popupAtBody: () => document.body }))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: (m, n, opts) => ({ name: `${m}.${n}`, ...opts }),
  }),
}))
vi.mock('@/components/data-picker/contract-picker.vue', () => ({
  default: {
    name: 'ContractPicker',
    props: {
      modelValue: Number,
      disabled: Boolean,
      allowClear: Boolean,
      exludedIds: Array,
      exludedParentIds: Array,
      exludedRenewalParentIds: Array,
    },
    emits: ['update:modelValue'],
    template: '<div class="picker" />',
  },
}))

import ParentContractValue from '@/modules/contracts/components/detail/parent-contract-value.vue'

const mountValue = (props = {}) =>
  mount(ParentContractValue, {
    props: { contractId: 7, ...props },
    global: {
      stubs: {
        FlotoLink: { name: 'FlotoLink', props: ['to', 'target'], template: '<a><slot /></a>' },
        MTooltip: { template: '<span><slot name="trigger" /><slot /></span>' },
        MIcon: { template: '<i />' },
      },
    },
  })

const pickerOf = (wrapper) => wrapper.findComponent({ name: 'ContractPicker' })

describe('ParentContractValue', () => {
  it('is an editable picker whether or not a parent is set, excluding the contract itself', () => {
    ;[mountValue(), mountValue({ modelValue: 1 })].forEach((wrapper) => {
      const picker = pickerOf(wrapper)
      expect(picker.props('disabled')).toBe(false)
      expect(picker.props('allowClear')).toBe(true)
      expect(picker.props('exludedIds')).toEqual([7])
      expect(picker.props('exludedParentIds')).toEqual([7])
      expect(picker.props('exludedRenewalParentIds')).toEqual([7])
    })
    expect(pickerOf(mountValue({ modelValue: 1 })).props('modelValue')).toBe(1)
  })

  // The dropdown only ever emits update:modelValue on a selection; listening
  // for `change` left the row unable to save a parent.
  it('saves a pick, a change to another parent, and a clear as 0', () => {
    const wrapper = mountValue({ modelValue: 1 })
    pickerOf(wrapper).vm.$emit('update:modelValue', 3)
    pickerOf(wrapper).vm.$emit('update:modelValue', '')
    expect(wrapper.emitted('change')).toEqual([[3], [0]])
  })

  // The legacy tags row linked the parent; a bare picker would lose that.
  it('links to the parent in a new tab only while one is set', () => {
    expect(mountValue().findComponent({ name: 'FlotoLink' }).exists()).toBe(false)
    const link = mountValue({ modelValue: 1 }).findComponent({ name: 'FlotoLink' })
    expect(link.props('target')).toBe('_blank')
    expect(link.props('to')).toEqual({ name: 'contract.view', params: { id: 1 } })
  })

  it('locks the picker on a cancelled contract but keeps the link', () => {
    const wrapper = mountValue({ modelValue: 1, disabled: true })
    expect(pickerOf(wrapper).props('disabled')).toBe(true)
    expect(wrapper.findComponent({ name: 'FlotoLink' }).exists()).toBe(true)
  })
})
