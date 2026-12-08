import { describe, it, expect, vi } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('@modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: {
    asset_hardware: 'hardware',
    asset_non_it: 'non_it',
  },
}))

vi.mock('@components/qualification/qualification-list.vue', () => ({
  default: {
    name: 'QualificationList',
    props: [
      'modelValue',
      'moduleName',
      'subModuleName',
      'operators',
      'qualificationOptions',
      'availableAssetType',
      'maxDays',
    ],
    methods: {
      collectQualifications() {
        return { groups: [{ id: 'q1' }], operators: ['and'] }
      },
    },
    template: `<div class="stub-QualificationList" :data-module-name="moduleName" :data-sub-module-name="subModuleName" :data-available-asset-type="availableAssetType"></div>`,
  },
}))

vi.mock('@components/approval/components/approval-action-list.vue', () => ({
  default: {
    name: 'ApprovalActionList',
    props: [
      'modelValue',
      'moduleName',
      'subModuleName',
      'serviceCatalogId',
      'actionOptions',
      'max',
    ],
    emits: ['update:modelValue'],
    template: `<div class="stub-ApprovalActionList" :data-max="max" :data-module-name="moduleName"></div>`,
  },
}))

vi.mock('@components/approval/config', () => ({
  default: { MAX_LEVEL: 5 },
}))

import ApprovalForm from '../../components/approval-form.vue'

const baseDefaultValue = {
  moduleName: 'request',
  parentId: undefined,
  assetTypeModuleName: 'asset_hardware',
  qualifications: { groups: [], operators: [] },
  actions: [],
}

const mountForm = (overrides = {}) =>
  mount(ApprovalForm, {
    props: {
      defaultValue: { ...baseDefaultValue, ...overrides.defaultValue },
      supportData: overrides.supportData || { qualifications: [], actions: [] },
      backRoute: overrides.backRoute || { name: 'admin.approval' },
      processing: overrides.processing || false,
    },
    global: {
      stubs: {
        FlotoFixedView: { template: '<div class="stub-FlotoFixedView"><slot /></div>' },
        FlotoPageHeader: {
          template: '<div class="stub-FlotoPageHeader"><slot /><slot name="after-title" /></div>',
        },
        FlotoScrollView: { template: '<div class="stub-FlotoScrollView"><slot /></div>' },
        FlotoForm: {
          emits: ['submit'],
          template: '<div class="stub-FlotoForm"><slot /><slot name="submit" /></div>',
          setup(_, { emit, expose }) {
            expose({ submit: () => emit('submit') })
          },
        },
        FlotoFormItem: {
          name: 'FlotoFormItem',
          props: ['label', 'rules', 'modelValue'],
          emits: ['update:modelValue'],
          template: '<div class="stub-FlotoFormItem"><slot /></div>',
        },
        FlotoModuleSelector: {
          name: 'FlotoModuleSelector',
          props: [
            'modelValue',
            'disabled',
            'availableModules',
            'options',
            'showAssetUpdateModule',
            'confirm',
          ],
          emits: ['update:modelValue'],
          template:
            '<div class="stub-FlotoModuleSelector" :data-disabled="disabled" :data-model-value="modelValue"></div>',
        },
        FlotoLink: {
          props: ['to', 'asButton', 'variant'],
          template: '<a class="stub-FlotoLink"><slot /></a>',
        },
        MButton: {
          template: '<button class="stub-MButton"><slot /></button>',
        },
        MIcon: { template: '<i class="stub-MIcon"></i>' },
        MDivider: { template: '<hr class="stub-MDivider" />' },
        MRow: { template: '<div class="stub-MRow"><slot /></div>' },
        MCol: { template: '<div class="stub-MCol"><slot /></div>' },
      },
    },
  })

const submitForm = async (wrapper) => {
  const buttons = wrapper.findAll('.stub-MButton')
  await buttons.find((b) => b.text() === 'create' || b.text() === 'update').trigger('click')
  await wrapper.vm.$nextTick()
}

const findFormItemById = (wrapper, id) =>
  wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.attributes('id') === id)

describe('ApprovalForm', () => {
  describe('rendering', () => {
    it('renders without errors', () => {
      const wrapper = mountForm()
      expect(wrapper.exists()).toBe(true)
    })

    it('shows "create" button text when no id', () => {
      const wrapper = mountForm()
      expect(wrapper.text()).toContain('create')
    })

    it('shows "update" button text when editing existing approval', () => {
      const wrapper = mountForm({ defaultValue: { id: 7 } })
      expect(wrapper.text()).toContain('update')
    })

    it('hides module selector when moduleName is service_catalog', () => {
      const wrapper = mountForm({ defaultValue: { moduleName: 'service_catalog' } })
      const selector = wrapper.find('.stub-FlotoModuleSelector')
      expect(selector.exists()).toBe(false)
    })

    it('shows module selector for non-service_catalog modules', () => {
      const wrapper = mountForm({ defaultValue: { moduleName: 'request' } })
      expect(wrapper.find('.stub-FlotoModuleSelector').exists()).toBe(true)
    })

    it('disables module selector when editing (id present)', () => {
      const wrapper = mountForm({ defaultValue: { moduleName: 'request', id: 3 } })
      const selector = wrapper.find('.stub-FlotoModuleSelector')
      expect(selector.attributes('data-disabled')).toBe('true')
    })

    it('shows asset-type selector when moduleName is asset', () => {
      const wrapper = mountForm({ defaultValue: { moduleName: 'asset' } })
      const selectors = wrapper.findAll('.stub-FlotoModuleSelector')
      expect(selectors.length).toBe(2)
    })

    it('shows asset-type selector when moduleName is asset_update', () => {
      const wrapper = mountForm({ defaultValue: { moduleName: 'asset_update' } })
      const selectors = wrapper.findAll('.stub-FlotoModuleSelector')
      expect(selectors.length).toBe(2)
    })

    it('hides asset-type selector for non-asset modules', () => {
      const wrapper = mountForm({ defaultValue: { moduleName: 'request' } })
      const selectors = wrapper.findAll('.stub-FlotoModuleSelector')
      expect(selectors.length).toBe(1)
    })
  })

  describe('passes computed props to children', () => {
    it('passes MAX_LEVEL from config to ApprovalActionList', () => {
      const wrapper = mountForm()
      expect(wrapper.find('.stub-ApprovalActionList').attributes('data-max')).toBe('5')
    })

    it('passes assetType system name to QualificationList for asset module', () => {
      const wrapper = mountForm({
        defaultValue: { moduleName: 'asset', assetTypeModuleName: 'asset_hardware' },
      })
      expect(wrapper.find('.stub-QualificationList').attributes('data-available-asset-type')).toBe(
        'hardware'
      )
    })

    it('rewrites asset_update to asset for QualificationList moduleName', () => {
      const wrapper = mountForm({ defaultValue: { moduleName: 'asset_update' } })
      expect(wrapper.find('.stub-QualificationList').attributes('data-module-name')).toBe('asset')
    })

    it('passes raw moduleName for non-asset modules', () => {
      const wrapper = mountForm({ defaultValue: { moduleName: 'request' } })
      expect(wrapper.find('.stub-QualificationList').attributes('data-module-name')).toBe('request')
    })
  })

  describe('module change handlers', () => {
    it('resetFormData: @update:modelValue on FlotoModuleSelector resets actions/qualifications and emits module-change', async () => {
      const wrapper = mountForm({ defaultValue: { moduleName: 'request' } })
      const selector = wrapper.findComponent({ name: 'FlotoModuleSelector' })
      await selector.vm.$emit('update:modelValue', 'problem')
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('module-change')).toBeTruthy()
      expect(wrapper.emitted('module-change')[0][0]).toBe('problem')
    })

    it('handleAssetTypeModuleNameChange: @update:modelValue on asset-type selector emits asset-type-module-change', async () => {
      const wrapper = mountForm({
        defaultValue: { moduleName: 'asset', assetTypeModuleName: 'asset_hardware' },
      })
      const selectors = wrapper.findAllComponents({ name: 'FlotoModuleSelector' })
      // Second selector is the asset type selector
      await selectors[1].vm.$emit('update:modelValue', 'asset_non_it')
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('asset-type-module-change')).toHaveLength(1)
      expect(wrapper.emitted('asset-type-module-change')[0][0]).toBe('asset_non_it')
    })

    it('resetFormData clears actions array', async () => {
      const wrapper = mountForm({
        defaultValue: { moduleName: 'request', actions: [{ id: 1 }] },
      })
      const selector = wrapper.findComponent({ name: 'FlotoModuleSelector' })
      await selector.vm.$emit('update:modelValue', 'change')
      await wrapper.vm.$nextTick()
      await submitForm(wrapper)
      expect(wrapper.emitted('save')[0][0].actions).toEqual([])
    })
  })

  describe('events', () => {
    it('emits save with collected qualifications when form submits', async () => {
      const wrapper = mountForm({ defaultValue: { name: 'My approval' } })
      // Click the update/create button which calls triggerSubmit → flotoFormRef.submit()
      const buttons = wrapper.findAll('.stub-MButton')
      const updateBtn = buttons.find((b) => b.text() === 'create' || b.text() === 'update')
      await updateBtn.trigger('click')
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('save')).toHaveLength(1)
      const payload = wrapper.emitted('save')[0][0]
      expect(payload.name).toBe('My approval')
      expect(payload.qualifications).toEqual({
        groups: [{ id: 'q1' }],
        operators: ['and'],
      })
    })
  })
  describe('v-model bindings', () => {
    it('name FlotoFormItem: update:modelValue lands in the saved payload', async () => {
      const wrapper = mountForm({ defaultValue: { name: 'Old name' } })
      await findFormItemById(wrapper, 'name-input').vm.$emit('update:modelValue', 'New name')
      await wrapper.vm.$nextTick()
      await submitForm(wrapper)
      expect(wrapper.emitted('save')[0][0].name).toBe('New name')
    })

    it('module FlotoModuleSelector: update:modelValue rebinds approval.moduleName', async () => {
      const wrapper = mountForm({ defaultValue: { moduleName: 'request' } })
      await wrapper
        .findComponent({ name: 'FlotoModuleSelector' })
        .vm.$emit('update:modelValue', 'problem')
      await wrapper.vm.$nextTick()
      expect(wrapper.find('.stub-QualificationList').attributes('data-module-name')).toBe('problem')
    })

    it('asset-type FlotoModuleSelector: update:modelValue rebinds approval.assetTypeModuleName', async () => {
      const wrapper = mountForm({
        defaultValue: { moduleName: 'asset', assetTypeModuleName: 'asset_hardware' },
      })
      const selectors = wrapper.findAllComponents({ name: 'FlotoModuleSelector' })
      await selectors[1].vm.$emit('update:modelValue', 'asset_non_it')
      await wrapper.vm.$nextTick()
      const qualificationList = wrapper.find('.stub-QualificationList')
      expect(qualificationList.attributes('data-sub-module-name')).toBe('asset_non_it')
      expect(qualificationList.attributes('data-available-asset-type')).toBe('non_it')
    })

    it('ApprovalActionList: update:modelValue lands in the saved payload', async () => {
      const wrapper = mountForm()
      await wrapper
        .findComponent({ name: 'ApprovalActionList' })
        .vm.$emit('update:modelValue', [{ id: 'a1', level: 1 }])
      await wrapper.vm.$nextTick()
      await submitForm(wrapper)
      expect(wrapper.emitted('save')[0][0].actions).toEqual([{ id: 'a1', level: 1 }])
    })
  })
})
