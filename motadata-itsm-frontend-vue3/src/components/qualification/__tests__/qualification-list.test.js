import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const ensurePickerData = vi.hoisted(() => vi.fn())

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/components/workflow/composables/useWorkflowPickerDataLoader', () => ({
  useWorkflowPickerDataLoader: () => ({ ensurePickerData }),
}))

const listStub = vi.hoisted(() => (name, qualType) => ({
  default: {
    name,
    inheritAttrs: false,
    props: ['qualType'],
    emits: ['update:model-value'],
    template: `<div class="${qualType}"><slot name="extra" /></div>`,
    setup() {
      return { collectQualifications: () => ({ qualType, groups: [] }) }
    },
  },
}))

vi.mock('../binary-qual-list.vue', () => listStub('BinaryQualificationList', 'binaryQual'))
vi.mock('../batch-qual-list.vue', () => listStub('BatchQualificationList', 'batchQual'))

import QualificationList from '../qualification-list.vue'

const mountComp = (props = {}, extra = {}) => mount(QualificationList, { props, ...extra })

describe('qualification-list.vue', () => {
  beforeEach(() => vi.clearAllMocks())

  describe('picking the right list', () => {
    it('renders the binary list for a binary qualification', () => {
      const wrapper = mountComp({ qualType: 'binaryQual' })
      expect(wrapper.findComponent({ name: 'BinaryQualificationList' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'BatchQualificationList' }).exists()).toBe(false)
    })

    it('renders the batch list for a batch qualification', () => {
      const wrapper = mountComp({ qualType: 'batchQual' })
      expect(wrapper.findComponent({ name: 'BatchQualificationList' }).exists()).toBe(true)
      expect(wrapper.findComponent({ name: 'BinaryQualificationList' }).exists()).toBe(false)
    })

    it('defaults to the batch list', () => {
      expect(mountComp().findComponent({ name: 'BatchQualificationList' }).exists()).toBe(true)
    })

    it('renders neither for an unknown type, rather than guessing', () => {
      const wrapper = mountComp({ qualType: 'somethingElse' })
      expect(wrapper.findComponent({ name: 'BatchQualificationList' }).exists()).toBe(false)
      expect(wrapper.findComponent({ name: 'BinaryQualificationList' }).exists()).toBe(false)
    })

    it('swaps lists when the type changes', async () => {
      const wrapper = mountComp({ qualType: 'batchQual' })
      await wrapper.setProps({ qualType: 'binaryQual' })
      expect(wrapper.findComponent({ name: 'BinaryQualificationList' }).exists()).toBe(true)
    })
  })

  describe('what it passes down', () => {
    it('re-injects the module name and options that inheritAttrs would have dropped', () => {
      const wrapper = mountComp({
        moduleName: 'request',
        qualificationOptions: [{ value: 'subject' }],
      })
      expect(wrapper.vm.$.setupState.childAttrs).toMatchObject({
        'module-name': 'request',
        'qualification-options': [{ value: 'subject' }],
      })
    })

    it('forwards unrelated attributes straight through', () => {
      const wrapper = mountComp({}, { attrs: { disabled: true, 'max-allowed-groups': 3 } })
      expect(wrapper.vm.$.setupState.childAttrs).toMatchObject({
        disabled: true,
        'max-allowed-groups': 3,
      })
    })

    // The parent's own listeners are stripped so the child cannot re-trigger them; this
    // component intercepts update:model-value and re-emits it itself.
    it('keeps the parent listeners to itself', () => {
      const onChange = vi.fn()
      const wrapper = mountComp({}, { attrs: { onChange, 'onUpdate:model-value': vi.fn() } })
      const childAttrs = wrapper.vm.$.setupState.childAttrs
      expect('onChange' in childAttrs).toBe(false)
      expect('onUpdate:model-value' in childAttrs).toBe(false)
    })

    it('passes named slots on to the batch list', () => {
      const wrapper = mountComp(
        { qualType: 'batchQual' },
        { slots: { extra: '<span class="from-parent" />' } }
      )
      expect(wrapper.find('.from-parent').exists()).toBe(true)
    })
  })

  describe('publishing edits', () => {
    it('re-emits an edit from the child for v-model', async () => {
      const wrapper = mountComp({ qualType: 'batchQual' })
      const value = { groups: [], operators: [], qualType: 'batchQual' }
      await wrapper
        .findComponent({ name: 'BatchQualificationList' })
        .vm.$emit('update:model-value', value)
      expect(wrapper.emitted('update:model-value')[0]).toEqual([value])
    })

    it('also emits change, for callers that watch that instead', () => {
      const wrapper = mountComp()
      wrapper.vm.$.setupState.handleModelValueUpdate({ groups: [] })
      expect(wrapper.emitted('change')[0]).toEqual([{ groups: [] }])
    })
  })

  describe('collecting the value on submit', () => {
    it('reads from the binary list when that is what is rendered', () => {
      expect(mountComp({ qualType: 'binaryQual' }).vm.collectQualifications().qualType).toBe(
        'binaryQual'
      )
    })

    it('reads from the batch list otherwise', () => {
      expect(mountComp({ qualType: 'batchQual' }).vm.collectQualifications().qualType).toBe(
        'batchQual'
      )
    })

    it('returns nothing when neither list is rendered', () => {
      expect(mountComp({ qualType: 'somethingElse' }).vm.collectQualifications()).toBeUndefined()
    })
  })

  describe('pre-loading picker data', () => {
    const options = [
      { value: 'subject', inputType: 'text' },
      { value: 'technician', inputType: 'technician' },
      { value: 'location', inputType: 'location' },
    ]

    it('warms the pickers for every non-basic option type on mount', () => {
      mountComp({ moduleName: 'request', qualificationOptions: options })
      expect(ensurePickerData).toHaveBeenCalledWith(['technician', 'location'], 'request')
    })

    it('leaves the basic input types alone — they need no store', () => {
      mountComp({
        moduleName: 'request',
        qualificationOptions: [
          { value: 'a', inputType: 'text' },
          { value: 'b', inputType: 'dropdown' },
          { value: 'c', inputType: 'textarea' },
          { value: 'd', inputType: 'number' },
        ],
      })
      expect(ensurePickerData).not.toHaveBeenCalled()
    })

    it('asks for each type once, however many options share it', () => {
      mountComp({
        moduleName: 'request',
        qualificationOptions: [
          { value: 'a', inputType: 'technician' },
          { value: 'b', inputType: 'technician' },
        ],
      })
      expect(ensurePickerData).toHaveBeenCalledWith(['technician'], 'request')
    })

    it('waits for a module name before loading anything', () => {
      mountComp({ qualificationOptions: options })
      expect(ensurePickerData).not.toHaveBeenCalled()
    })

    it('loads once the module name arrives', async () => {
      const wrapper = mountComp({ qualificationOptions: options })
      await wrapper.setProps({ moduleName: 'request' })
      expect(ensurePickerData).toHaveBeenCalledWith(['technician', 'location'], 'request')
    })

    it('warms the pickers for the types already used by a saved value', () => {
      mountComp(
        { moduleName: 'request', qualificationOptions: options },
        { attrs: { 'model-value': { groups: [{ operands: [{ qualification: 'technician' }] }] } } }
      )
      expect(ensurePickerData).toHaveBeenCalledWith(['technician'], 'request')
    })

    it('reads a saved value given as a bare array of groups', () => {
      mountComp(
        { moduleName: 'request', qualificationOptions: options },
        { attrs: { modelValue: [{ operands: [{ qualification: 'location' }] }] } }
      )
      expect(ensurePickerData).toHaveBeenCalledWith(['location'], 'request')
    })

    it('ignores a saved value whose fields all use basic inputs', () => {
      mountComp(
        { moduleName: 'request', qualificationOptions: [{ value: 'subject', inputType: 'text' }] },
        { attrs: { 'model-value': { groups: [{ operands: [{ qualification: 'subject' }] }] } } }
      )
      expect(ensurePickerData).not.toHaveBeenCalled()
    })

    it('ignores an empty saved value', () => {
      mountComp(
        { moduleName: 'request', qualificationOptions: [{ value: 'a', inputType: 'text' }] },
        { attrs: { 'model-value': { groups: [] } } }
      )
      expect(ensurePickerData).not.toHaveBeenCalled()
    })

    it('survives a saved group with no operands', () => {
      mountComp(
        { moduleName: 'request', qualificationOptions: [{ value: 'a', inputType: 'text' }] },
        { attrs: { 'model-value': { groups: [{ guid: 'g1' }] } } }
      )
      expect(ensurePickerData).not.toHaveBeenCalled()
    })

    it('survives a saved field that is no longer an available option', () => {
      mountComp(
        { moduleName: 'request', qualificationOptions: [{ value: 'a', inputType: 'text' }] },
        { attrs: { 'model-value': { groups: [{ operands: [{ qualification: 'gone' }] }] } } }
      )
      expect(ensurePickerData).not.toHaveBeenCalled()
    })
  })
})
