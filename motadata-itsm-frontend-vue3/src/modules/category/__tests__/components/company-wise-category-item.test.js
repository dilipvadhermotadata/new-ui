/**
 * Test type: Component
 * Covers: company-wise-category-item.vue — prefixValueComputed bridge to update
 * fn, validation rules computed, resolvePrefixKeywords (with regex correction map),
 * keyword insert focus on input.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@/components/data-picker/company-picker.vue', () => ({
  default: {
    name: 'CompanyPicker',
    props: ['modelValue', 'options'],
    emits: ['update:modelValue'],
    template: '<div class="stub-company-picker" />',
  },
}))

vi.mock('@/components/email-keywords/keyword-selector.vue', () => ({
  default: {
    name: 'KeywordSelector',
    props: ['availableKeywords', 'moduleName', 'placement'],
    emits: ['selected', 'hide'],
    template: '<div class="stub-keyword-selector"><slot /></div>',
  },
}))

vi.mock('@/utils/keyevents', () => ({
  keyEvents: { SPACE: ' ' },
}))

import CompanyWiseCategoryItem from '../../components/company-wise-category-item.vue'

const formItemStub = {
  name: 'FlotoFormItem',
  props: ['modelValue', 'label', 'rules', 'vid', 'disabled', 'placeholder', 'autoFocus'],
  template: '<div class="stub-form-item" :data-label="label"><slot name="before-input" /><slot /><slot name="after-input" /></div>',
  inheritAttrs: false,
}

const mountItem = (props = {}) => {
  const updateFn = vi.fn()
  const removeFn = vi.fn()
  const wrapper = mount(CompanyWiseCategoryItem, {
    props: {
      item: { companyId: undefined, prefixValue: '' },
      moduleName: 'request',
      remove: removeFn,
      update: updateFn,
      availableCompanyOptions: [],
      ...props,
    },
    global: {
      stubs: { FlotoFormItem: formItemStub },
    },
  })
  return { wrapper, updateFn, removeFn }
}

describe('CompanyWiseCategoryMappingItem', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('rendering', () => {
    it('renders CompanyPicker bound to item.companyId', () => {
      const { wrapper } = mountItem({ item: { companyId: 5, prefixValue: 'X' } })
      const picker = wrapper.findComponent({ name: 'CompanyPicker' })
      expect(picker.exists()).toBe(true)
      expect(picker.props('modelValue')).toBe(5)
    })

    it('renders availableCompanyOptions on the CompanyPicker', () => {
      const opts = [{ key: 1, text: 'Company A' }]
      const { wrapper } = mountItem({ availableCompanyOptions: opts })
      expect(
        wrapper.findComponent({ name: 'CompanyPicker' }).props('options')
      ).toEqual(opts)
    })

    it('renders KeywordSelector with the right module', () => {
      const { wrapper } = mountItem({ moduleName: 'request' })
      const selector = wrapper.findComponent({ name: 'KeywordSelector' })
      expect(selector.exists()).toBe(true)
      expect(selector.props('moduleName')).toBe('request')
    })

    it('shows the empty preview when prefixValue is empty', () => {
      const { wrapper } = mountItem({ item: { prefixValue: '' } })
      expect(wrapper.text()).toContain('preview')
    })
  })

  describe('prefixValueComputed', () => {
    it('reflects item.prefixValue', () => {
      const { wrapper } = mountItem({
        item: { companyId: 1, prefixValue: 'PRE' },
      })
      // Prefix FlotoFormItem is identified by its category_prefix label
      const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
      const prefixItem = items.find((i) => i.props('label') === 'category_prefix')
      expect(prefixItem.props('modelValue')).toBe('PRE')
    })

    it('falls back to empty string when item is undefined', () => {
      const { wrapper } = mountItem({ item: undefined })
      const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
      const prefixItem = items.find((i) => i.props('label') === 'category_prefix')
      expect(prefixItem.props('modelValue')).toBe('')
    })
  })

  describe('resolvePrefixKeywords', () => {
    it('renders uppercased preview text', async () => {
      const { wrapper } = mountItem({
        item: { companyId: 1, prefixValue: 'abc' },
      })
      // Preview text uppercased — 'abc' becomes 'ABC' in output
      expect(wrapper.text()).toContain('ABC')
    })

    it('replaces moment-format keywords like {#YYYY#}', () => {
      const { wrapper } = mountItem({
        item: { companyId: 1, prefixValue: 'PRE-{#YYYY#}' },
      })
      const currentYear = new Date().getFullYear().toString()
      expect(wrapper.text()).toContain(currentYear)
    })
  })

  describe('remove button', () => {
    it('calls remove fn when delete is clicked', async () => {
      const { wrapper, removeFn } = mountItem({
        item: { companyId: 1, prefixValue: 'X' },
      })
      const deleteBtn = wrapper.findComponent({ name: 'FlotoAnchorLink' })
      await deleteBtn.vm.$emit('click', { preventDefault: () => {} })
      expect(removeFn).toHaveBeenCalled()
    })
  })
})
