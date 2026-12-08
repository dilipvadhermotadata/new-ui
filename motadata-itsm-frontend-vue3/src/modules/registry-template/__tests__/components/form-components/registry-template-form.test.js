/**
 * Test type: Component
 * Covers: registry-template-form.vue — formValue computed branch on `withSubmit`,
 * disable computed (canEdit + props.disabled), submit emit, defineExpose({ submit }).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

vi.mock('../../../components/form-components/registry-item-list.vue', () => ({
  default: {
    name: 'RegistryItemList',
    props: ['modelValue', 'disabled'],
    emits: ['update:modelValue'],
    template: `<div class="stub-item-list" :data-disabled="disabled" />`,
  },
}))

import RegistryTemplateForm from '../../../components/form-components/registry-template-form.vue'

const flotoFormStub = {
  name: 'FlotoForm',
  emits: ['submit'],
  methods: {
    submit() {
      this.$emit('submit')
    },
  },
  template:
    '<form class="stub-form" @submit.prevent="$emit(\'submit\')"><slot /><slot name="submit" /></form>',
}

const formItemStub = {
  name: 'FlotoFormItem',
  props: ['modelValue', 'disabled', 'rules', 'label', 'placeholder'],
  emits: ['update:modelValue'],
  template: `<div class="stub-form-item" :data-disabled="disabled"><slot /></div>`,
  inheritAttrs: false,
}

const mountForm = (props = {}) =>
  mount(RegistryTemplateForm, {
    props,
    global: {
      stubs: {
        FlotoForm: flotoFormStub,
        FlotoFormItem: formItemStub,
      },
    },
  })

describe('RegistryTemplateForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders the FlotoForm wrapper with name + description form items', () => {
    const wrapper = mountForm()
    expect(wrapper.findComponent({ name: 'FlotoForm' }).exists()).toBe(true)
    const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
    expect(items.length).toBeGreaterThanOrEqual(3)
  })

  it('renders the embedded RegistryItemList', () => {
    const wrapper = mountForm()
    expect(wrapper.findComponent({ name: 'RegistryItemList' }).exists()).toBe(true)
  })

  describe('formValue (withSubmit branch)', () => {
    it('uses an internal copy when withSubmit is true (default)', async () => {
      const wrapper = mountForm({
        defaultValue: { name: 'preset' },
      })
      const list = wrapper.findComponent({ name: 'RegistryItemList' })
      // Internal value is editable without emitting update:modelValue
      await list.vm.$emit('update:modelValue', [{ id: 'x' }])
      // No update:modelValue emit because withSubmit=true uses internal ref
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    })

    it('reads from props.modelValue when withSubmit is false', () => {
      const wrapper = mountForm({
        withSubmit: false,
        modelValue: { name: 'external-name', registryItems: [{ id: 'x' }] },
      })
      const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
      const nameItem = items.find((i) => i.props('label') === 'name')
      expect(nameItem.props('modelValue')).toBe('external-name')
      const list = wrapper.findComponent({ name: 'RegistryItemList' })
      expect(list.props('modelValue')).toEqual([{ id: 'x' }])
    })

    it('merges defaultValue and modelValue into initial state when withSubmit is true', () => {
      const wrapper = mountForm({
        defaultValue: { name: 'def-name', description: 'def-desc' },
        modelValue: { description: 'override-desc' },
      })
      // The first FlotoFormItem holds name from defaultValue
      const items = wrapper.findAllComponents({ name: 'FlotoFormItem' })
      const nameItem = items.find((i) => i.props('label') === 'name')
      const descriptionItem = items.find((i) => i.props('label') === 'description')
      expect(nameItem.props('modelValue')).toBe('def-name')
      expect(descriptionItem.props('modelValue')).toBe('override-desc')
    })
  })

  describe('disable computed', () => {
    it('is false by default for a new template (no id)', () => {
      const wrapper = mountForm({
        defaultValue: { name: 'x', registryItems: [] },
      })
      const list = wrapper.findComponent({ name: 'RegistryItemList' })
      expect(list.attributes('data-disabled')).toBe('false')
    })

    it('is true when defaultValue has id and canEdit is false', () => {
      const wrapper = mountForm({
        defaultValue: { id: 5, name: 'x', canEdit: false },
      })
      const list = wrapper.findComponent({ name: 'RegistryItemList' })
      expect(list.attributes('data-disabled')).toBe('true')
    })

    it('is true when props.disabled is true', () => {
      const wrapper = mountForm({
        defaultValue: { name: 'x' },
        disabled: true,
      })
      const list = wrapper.findComponent({ name: 'RegistryItemList' })
      expect(list.attributes('data-disabled')).toBe('true')
    })

    it('is false when id is set but canEdit is true', () => {
      const wrapper = mountForm({
        defaultValue: { id: 5, canEdit: true },
      })
      const list = wrapper.findComponent({ name: 'RegistryItemList' })
      expect(list.attributes('data-disabled')).toBe('false')
    })
  })

  describe('submit flow', () => {
    it('emits submit with the current formValue when FlotoForm submits', async () => {
      const wrapper = mountForm({
        defaultValue: { name: 'tpl', description: 'desc' },
      })
      await wrapper.findComponent({ name: 'FlotoForm' }).vm.$emit('submit')
      expect(wrapper.emitted('submit')).toBeTruthy()
      const payload = wrapper.emitted('submit')[0][0]
      expect(payload).toMatchObject({ name: 'tpl', description: 'desc' })
    })

    it('exposes a submit() method that triggers the inner form submit', async () => {
      const wrapper = mountForm({
        defaultValue: { name: 'tpl' },
      })
      expect(typeof wrapper.vm.submit).toBe('function')
      wrapper.vm.submit()
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('submit')).toBeTruthy()
    })
  })
  describe('v-model bindings', () => {
    // withSubmit=true (the default) routes formValue through the internal
    // `reistryTemplate` ref, so assert via setupState + the emitted submit payload.
    const findItemByLabel = (wrapper, label) =>
      wrapper.findAllComponents({ name: 'FlotoFormItem' }).find((c) => c.props('label') === label)

    it('name FlotoFormItem: update:modelValue writes formValue.name and reaches the submit payload', async () => {
      const wrapper = mountForm()
      await findItemByLabel(wrapper, 'name').vm.$emit('update:modelValue', 'Baseline registry')
      expect(wrapper.vm.$.setupState.formValue.name).toBe('Baseline registry')
      await wrapper.find('.stub-form').trigger('submit')
      expect(wrapper.emitted('submit')[0][0]).toMatchObject({ name: 'Baseline registry' })
    })

    it('description FlotoFormItem: update:modelValue writes formValue.description', async () => {
      const wrapper = mountForm()
      await findItemByLabel(wrapper, 'description').vm.$emit('update:modelValue', 'Windows keys')
      expect(wrapper.vm.$.setupState.formValue.description).toBe('Windows keys')
    })

    it('RegistryItemList: update:modelValue writes formValue.registryItems and reaches the submit payload', async () => {
      const wrapper = mountForm()
      const items = [{ id: 'r1', itemAction: 'add_key' }]
      await wrapper.findComponent({ name: 'RegistryItemList' }).vm.$emit('update:modelValue', items)
      expect(wrapper.vm.$.setupState.formValue.registryItems).toEqual(items)
      await wrapper.find('.stub-form').trigger('submit')
      expect(wrapper.emitted('submit')[0][0]).toMatchObject({ registryItems: items })
    })

    it('withSubmit=false: RegistryItemList update:modelValue is forwarded as the component update:modelValue', async () => {
      const wrapper = mountForm({ withSubmit: false, modelValue: { registryItems: [] } })
      const items = [{ id: 'r2' }]
      await wrapper.findComponent({ name: 'RegistryItemList' }).vm.$emit('update:modelValue', items)
      expect(wrapper.props('modelValue').registryItems).toEqual(items)
    })
  })
})
