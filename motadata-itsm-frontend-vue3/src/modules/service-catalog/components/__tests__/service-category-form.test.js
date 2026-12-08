import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

vi.mock('@/state/msp-config', () => ({
  useMspConfigComputed: () => ({
    enableMsp: { value: false },
  }),
}))

vi.mock('../../utils/option-map', () => ({
  MAX_RESTRICTED_REQUESTERS: 1000,
  serviceCatelogPermissionMap: () => [
    { text: 'public', key: 'public' },
    { text: 'all_logged_in_users', key: 'all_logged_user' },
    { text: 'restricted', key: 'restricted' },
  ],
}))

vi.mock('@utils/keyevents', () => ({
  keyEvents: { SPACE: ' ', ENTER: 'Enter' },
}))

vi.mock('@/components/email-keywords/keyword-selector.vue', () => ({
  default: { name: 'KeywordSelector', template: '<div><slot /></div>' },
}))

vi.mock('@/components/data-picker/company-picker.vue', () => ({
  default: { name: 'CompanyPicker', template: '<div />' },
}))

vi.mock('@/modules/category/components/company-wise-category-mapping.vue', () => ({
  default: {
    name: 'CompanyWiseCategoryMapping',
    // Mirrors the real component's Vue 2 `value`/`change` contract so the binding is assertable.
    props: [
      'value',
      'modelValue',
      'moduleName',
      'availableCompanyCategoryKeywords',
      'allowedCompanyIds',
    ],
    emits: ['change', 'update:modelValue'],
    template: '<div />',
  },
}))

vi.mock('@/constants', () => ({
  default: { SERVICE_CATALOG: 'service_catalog' },
}))

import { shallowMount } from '@vue/test-utils'
import ServiceCategoryForm from '../service-category-form.vue'

describe('ServiceCategoryForm', () => {
  const folder = {
    id: 1,
    name: 'Test Category',
    description: 'A test',
    categoryPrefix: 'TC',
    accessLevel: 'public',
    requesterGroupIds: [],
    companyIds: [],
    companyWisePrefix: [],
  }

  it('renders without errors', () => {
    const wrapper = shallowMount(ServiceCategoryForm, {
      props: { folder },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('emits change when formData is set', async () => {
    const resetForm = vi.fn()
    const wrapper = shallowMount(ServiceCategoryForm, {
      props: { folder, resetForm },
    })
    // Trigger change via formData setter
    wrapper.vm.$.setupState.formData = { ...folder, name: 'Updated' }
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('change')).toBeTruthy()
  })

  it('computes validationRules with required true when folder has id', () => {
    const wrapper = shallowMount(ServiceCategoryForm, {
      props: { folder },
    })
    const rules = wrapper.vm.$.setupState.validationRules
    expect(rules.required).toBe(true)
    expect(rules.string_without_space).toBe(true)
  })

  it('computes validationRules with required false when no id', () => {
    const wrapper = shallowMount(ServiceCategoryForm, {
      props: { folder: { ...folder, id: undefined } },
    })
    const rules = wrapper.vm.$.setupState.validationRules
    expect(rules.required).toBe(false)
  })

  it('resolveKeywords handles empty string', () => {
    const wrapper = shallowMount(ServiceCategoryForm, {
      props: { folder },
    })
    const result = wrapper.vm.$.setupState.resolveKeywords('')
    expect(result).toBe('')
  })

  it('resolveKeywords handles plain text', () => {
    const wrapper = shallowMount(ServiceCategoryForm, {
      props: { folder },
    })
    const result = wrapper.vm.$.setupState.resolveKeywords('PREFIX')
    expect(result).toBe('PREFIX')
  })

  it('resolveKeywords returns empty string for null/undefined', () => {
    const wrapper = shallowMount(ServiceCategoryForm, {
      props: { folder },
    })
    expect(wrapper.vm.$.setupState.resolveKeywords(null)).toBe('')
    expect(wrapper.vm.$.setupState.resolveKeywords(undefined)).toBe('')
  })

  it('accepts moduleName prop', () => {
    const wrapper = shallowMount(ServiceCategoryForm, {
      props: { folder, moduleName: 'service_catalog' },
    })
    expect(wrapper.props('moduleName')).toBe('service_catalog')
  })

  // Bug 43096 — CompanyWiseCategoryMapping exposes the Vue 2 `value`/`change` contract.
  // Binding it with `v-model` (modelValue/update:modelValue) silently drops every update,
  // which made "Add Company wise Prefix" look unclickable.
  describe('company-wise prefix binding', () => {
    const mspFolder = (overrides = {}) => ({
      ...folder,
      companyIds: [1],
      companyWisePrefix: [],
      ...overrides,
    })

    const findMapping = (currentFolder) =>
      shallowMount(ServiceCategoryForm, { props: { folder: currentFolder } }).findComponent({
        name: 'CompanyWiseCategoryMapping',
      })

    it('renders the mapping once a company access level is selected', () => {
      expect(findMapping(mspFolder()).exists()).toBe(true)
    })

    it('passes companyWisePrefix down through the value prop', () => {
      const rows = [{ guid: 'g1', companyId: 1, prefixValue: 'AB' }]
      const mapping = findMapping(mspFolder({ companyWisePrefix: rows }))
      expect(mapping.props('value')).toEqual(rows)
    })

    it('persists rows emitted through change', async () => {
      const currentFolder = mspFolder()
      const mapping = findMapping(currentFolder)
      const rows = [{ guid: 'g1', companyId: 1, prefixValue: '' }]
      await mapping.vm.$emit('change', rows)
      expect(currentFolder.companyWisePrefix).toEqual(rows)
    })

    it('resets company-wise prefixes when the company access level changes', () => {
      const currentFolder = mspFolder({
        companyWisePrefix: [{ guid: 'g1', companyId: 1, prefixValue: 'AB' }],
      })
      const wrapper = shallowMount(ServiceCategoryForm, { props: { folder: currentFolder } })
      wrapper.vm.$.setupState.handleCompanyAccessLevelChange([2])
      expect(currentFolder.companyWisePrefix).toEqual([])
      expect(currentFolder.companyIds).toEqual([2])
    })
  })

  describe('Restricted access', () => {
    const restrictedFolder = {
      ...folder,
      accessLevel: 'restricted',
      requesterGroupIds: [12],
      requesterIds: [5501, 5502],
    }

    it.each([
      ['public', false],
      ['all_logged_user', false],
      ['restricted', true],
    ])('isRestrictedAccess is %s -> %s', (accessLevel, expected) => {
      const wrapper = shallowMount(ServiceCategoryForm, {
        props: { folder: { ...folder, accessLevel } },
      })
      expect(wrapper.vm.$.setupState.isRestrictedAccess).toBe(expected)
    })

    it('caps requesters at 1000 and does not require either picker', () => {
      const wrapper = shallowMount(ServiceCategoryForm, {
        props: { folder: restrictedFolder },
      })
      const rules = wrapper.vm.$.setupState.restrictedRequesterRules
      expect(rules).toEqual({ array_max_length: 1000 })
      expect(rules).not.toHaveProperty('required')
    })

    it('does not reset the form while access stays Restricted', async () => {
      const resetForm = vi.fn()
      const wrapper = shallowMount(ServiceCategoryForm, {
        props: { folder: restrictedFolder, resetForm },
      })
      await wrapper.setProps({ folder: { ...restrictedFolder, name: 'Renamed' } })
      expect(resetForm).not.toHaveBeenCalled()
    })

    it('clears selections through resetForm without mutating the folder prop', async () => {
      const resetForm = vi.fn()
      const wrapper = shallowMount(ServiceCategoryForm, {
        props: { folder: restrictedFolder, resetForm },
      })
      const switched = { ...restrictedFolder, accessLevel: 'public' }
      await wrapper.setProps({ folder: switched })
      expect(resetForm).toHaveBeenCalledWith({
        ...switched,
        requesterGroupIds: [],
        requesterIds: [],
      })
      expect(switched.requesterGroupIds).toEqual([12])
      expect(switched.requesterIds).toEqual([5501, 5502])
    })

    it('emits change with cleared selections when no resetForm is provided', async () => {
      const wrapper = shallowMount(ServiceCategoryForm, {
        props: { folder: restrictedFolder },
      })
      await wrapper.setProps({ folder: { ...restrictedFolder, accessLevel: 'all_logged_user' } })
      const [payload] = wrapper.emitted('change').at(-1)
      expect(payload.accessLevel).toBe('all_logged_user')
      expect(payload.requesterGroupIds).toEqual([])
      expect(payload.requesterIds).toEqual([])
    })
  })
})
