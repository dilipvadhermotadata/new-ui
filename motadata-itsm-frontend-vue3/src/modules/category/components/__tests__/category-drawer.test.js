import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: () => ({ enableMsp: { value: false } }),
}))

vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    CATEGORY: 'category',
  },
}))

vi.mock('../../category-api', () => ({
  updateCategoryApi: vi.fn(() => Promise.resolve({ id: 1, name: 'updated' })),
  createCategoryApi: vi.fn(() => Promise.resolve({ id: 2, name: 'created' })),
}))

vi.mock('@/components/email-keywords/keyword-selector.vue', () => ({
  default: { name: 'KeywordSelector', template: '<div />' },
}))

vi.mock('../company-wise-category-mapping.vue', () => ({
  default: { name: 'CompanyWiseCategoryMapping', template: '<div />' },
}))

vi.mock('@/components/color-picker.vue', () => ({
  default: { name: 'ColorPicker', template: '<div />' },
}))

import CategoryDrawer from '../category-drawer.vue'
import { updateCategoryApi, createCategoryApi } from '../../category-api'

describe('CategoryDrawer', () => {
  it('mounts', () => {
    const wrapper = shallowMount(CategoryDrawer, {
      props: { open: true, moduleName: 'request' },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('initializes category with default color', () => {
    const wrapper = shallowMount(CategoryDrawer, {
      props: { open: true, moduleName: 'request' },
    })
    expect(wrapper.vm.$.setupState.category.color).toBe('#cecece')
  })

  it('initializes category with defaultValue', () => {
    const wrapper = shallowMount(CategoryDrawer, {
      props: { open: true, moduleName: 'request', defaultValue: { name: 'hello' } },
    })
    expect(wrapper.vm.$.setupState.category.name).toBe('hello')
  })

  it('categoryPrefix get/set works', () => {
    const wrapper = shallowMount(CategoryDrawer, {
      props: { open: true, moduleName: 'request' },
    })
    wrapper.vm.$.setupState.categoryPrefix = 'TEST'
    expect(wrapper.vm.$.setupState.category.categoryPrefix).toBe('TEST')
    expect(wrapper.vm.$.setupState.categoryPrefix).toBe('TEST')
  })

  it('validationRules for new (no id) does not require', () => {
    const wrapper = shallowMount(CategoryDrawer, {
      props: { open: true, moduleName: 'request' },
    })
    const r = wrapper.vm.$.setupState.validationRules
    expect(r.required).toBe(false)
    expect(r.string_without_space).toBe(true)
  })

  it('validationRules requires when id present', () => {
    const wrapper = shallowMount(CategoryDrawer, {
      props: { open: true, moduleName: 'request', defaultValue: { id: 5 } },
    })
    expect(wrapper.vm.$.setupState.validationRules.required).toBe(true)
  })

  it('validationRules min_value when prefixCount < 2', () => {
    const wrapper = shallowMount(CategoryDrawer, {
      props: { open: true, moduleName: 'request' },
    })
    expect(wrapper.vm.$.setupState.validationRules.min_value).toBe(2)
  })

  it('onSubmit calls create when no id', async () => {
    const wrapper = shallowMount(CategoryDrawer, {
      props: { open: true, moduleName: 'request' },
    })
    await wrapper.vm.$.setupState.onSubmit()
    expect(createCategoryApi).toHaveBeenCalled()
    expect(wrapper.emitted('add')).toBeTruthy()
    expect(wrapper.emitted('hide')).toBeTruthy()
  })

  it('onSubmit calls update when id exists', async () => {
    const wrapper = shallowMount(CategoryDrawer, {
      props: { open: true, moduleName: 'request', defaultValue: { id: 1, name: 'x' } },
    })
    await wrapper.vm.$.setupState.onSubmit()
    expect(updateCategoryApi).toHaveBeenCalled()
    expect(wrapper.emitted('update')).toBeTruthy()
  })

  it('onSubmit includes parentId when parent prop set', async () => {
    const wrapper = shallowMount(CategoryDrawer, {
      props: { open: true, moduleName: 'request', parent: { id: 99 } },
    })
    await wrapper.vm.$.setupState.onSubmit()
    expect(createCategoryApi).toHaveBeenCalledWith('request', expect.objectContaining({ parentId: 99 }))
  })

  it('resolveKeywords handles empty string', () => {
    const wrapper = shallowMount(CategoryDrawer, {
      props: { open: true, moduleName: 'request' },
    })
    const result = wrapper.vm.$.setupState.resolveKeywords('')
    expect(result).toBeUndefined()
  })

  it('resolveKeywords processes raw text', () => {
    const wrapper = shallowMount(CategoryDrawer, {
      props: { open: true, moduleName: 'request' },
    })
    const r = wrapper.vm.$.setupState.resolveKeywords('hello')
    expect(typeof r).toBe('string')
    expect(r).toContain('HELLO')
  })

  it('resolveKeywords processes keyword like {#yy#}', () => {
    const wrapper = shallowMount(CategoryDrawer, {
      props: { open: true, moduleName: 'request' },
    })
    const r = wrapper.vm.$.setupState.resolveKeywords('{#yy#}')
    expect(typeof r).toBe('string')
  })

  it('prefixKeywordSelectorHide handles missing element', () => {
    document.querySelector = vi.fn(() => null)
    document.getElementById = vi.fn(() => null)
    const wrapper = shallowMount(CategoryDrawer, {
      props: { open: true, moduleName: 'request' },
    })
    expect(() => wrapper.vm.$.setupState.prefixKeywordSelectorHide()).not.toThrow()
  })
})
