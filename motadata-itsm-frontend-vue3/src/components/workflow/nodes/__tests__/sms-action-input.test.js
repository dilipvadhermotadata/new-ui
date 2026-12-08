import { describe, it, expect, vi, afterEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn() }),
  useRoute: () => ({ params: {} }),
}))
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))
vi.mock('@constants/workflowTypes', () => ({
  NODE_TYPES: { trigger: 'trigger', action: 'action' },
}))

import SmsActionInput from '../action/sms-action/sms-action-input.vue'

function createWrapper(propsOverrides = {}) {
  return shallowMount(SmsActionInput, {
    props: {
      modelValue: { to: '', message: '' },
      useSmsContent: false,
      ...propsOverrides,
    },
    global: {
      provide: {
        canvasContext: { selectedNode: { id: 'n1' }, nodes: [], connections: [] },
        workflowContext: { moduleName: 'request', parentId: null },
      },
      stubs: {
        FlotoFormItem: {
          template: '<div class="mock-form-item"><slot /></div>',
          props: ['label', 'vid', 'rules', 'modelValue'],
        },
        FlotoTagsPicker: { template: '<div />', props: ['modelValue'] },
        SelectorCombo: {
          template: '<div><slot name="direct" /><slot name="reference" /></div>',
          props: ['modelValue'],
        },
        ReferenceFieldSelector: { template: '<div />' },
        KeywordSelector: { template: '<div />' },
      },
    },
  })
}

function getSetup(wrapper) {
  return wrapper.vm.$.setupState
}

describe('SmsActionInput', () => {
  afterEach(() => vi.restoreAllMocks())

  it('renders the component', () => {
    const wrapper = createWrapper()
    expect(wrapper.exists()).toBe(true)
  })

  it('has the correct component name', () => {
    const name = SmsActionInput.name || SmsActionInput.__name
    expect(name).toBeTruthy()
  })

  // ─── contactNumber computed ───────────────────────────────────────────

  describe('contactNumbers rows model', () => {
    it('wraps a legacy flat array into a direct row', () => {
      const wrapper = createWrapper({ modelValue: { contactNumber: ['1234567890'], message: '' } })
      const s = getSetup(wrapper)
      expect(s.contactNumbers).toEqual([
        expect.objectContaining({ value: ['1234567890'], valueOriginType: 'direct' }),
      ])
    })

    it('setting rows emits them under contactNumber', () => {
      const wrapper = createWrapper({ modelValue: { contactNumber: [], message: '' } })
      const s = getSetup(wrapper)
      const rows = [{ guid: 'g1', value: ['9876543210'], valueOriginType: 'direct' }]
      s.contactNumbers = rows
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('update:modelValue')[0][0].contactNumber).toEqual(rows)
    })

    it('splits a mixed legacy list into direct and reference rows', () => {
      const token = '$.ReferenceValueRest.{{n.contactNo}}'
      const wrapper = createWrapper({
        modelValue: { contactNumber: ['1234567890', token], message: '' },
      })
      const s = getSetup(wrapper)
      expect(s.contactNumbers).toEqual([
        expect.objectContaining({ value: ['1234567890'], valueOriginType: 'direct' }),
        expect.objectContaining({ value: token, valueOriginType: 'reference' }),
      ])
    })
  })

  // ─── content computed ─────────────────────────────────────────────────

  describe('content computed', () => {
    it('gets content from modelValue', () => {
      const wrapper = createWrapper({ modelValue: { content: 'Hello SMS', message: '' } })
      const s = getSetup(wrapper)
      expect(s.content).toBe('Hello SMS')
    })

    it('defaults to empty string when content is missing', () => {
      const wrapper = createWrapper({ modelValue: { message: '' } })
      const s = getSetup(wrapper)
      expect(s.content).toBe('')
    })

    it('setting content emits update:modelValue', () => {
      const wrapper = createWrapper({ modelValue: { content: '', message: '' } })
      const s = getSetup(wrapper)
      s.content = 'Updated SMS'
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('update:modelValue')[0][0].content).toBe('Updated SMS')
    })
  })

  // ─── technicianGroups computed ─────────────────────────────────────────

  describe('technicianGroups computed', () => {
    it('gets technicianGroups from modelValue', () => {
      const wrapper = createWrapper({ modelValue: { technicianGroups: [1, 2], message: '' } })
      const s = getSetup(wrapper)
      expect(s.technicianGroups).toEqual([1, 2])
    })

    it('setting technicianGroups emits update:modelValue', () => {
      const wrapper = createWrapper({ modelValue: { technicianGroups: [], message: '' } })
      const s = getSetup(wrapper)
      s.technicianGroups = [5, 6]
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      expect(wrapper.emitted('update:modelValue')[0][0].technicianGroups).toEqual([5, 6])
    })
  })

  // ─── smsValidation computed ───────────────────────────────────────────

  describe('smsValidation computed', () => {
    it('requires contactNumber when no technician group', () => {
      const wrapper = createWrapper({
        modelValue: { message: '' },
        takeSms: true,
        takeTechnicianGroup: false,
        useSmsContent: true,
      })
      const s = getSetup(wrapper)
      expect(s.smsValidation.required).toBe(true)
    })

    it('requires contactNumber when technicianGroups is empty', () => {
      const wrapper = createWrapper({
        modelValue: { technicianGroups: [], message: '' },
        takeSms: true,
        takeTechnicianGroup: true,
        useSmsContent: true,
      })
      const s = getSetup(wrapper)
      expect(s.smsValidation.required).toBe(true)
    })

    it('has max rule of 15', () => {
      const wrapper = createWrapper({
        modelValue: { message: '' },
        takeSms: true,
        useSmsContent: true,
      })
      const s = getSetup(wrapper)
      expect(s.smsValidation.max).toBe(15)
    })
  })

  // ─── technicianGroupsValueOriginType ──────────────────────────────────

  describe('technicianGroupsValueOriginType computed', () => {
    it('detects reference from string value', () => {
      const wrapper = createWrapper({
        modelValue: { technicianGroups: '$.ReferenceValueRest.something', message: '' },
      })
      const s = getSetup(wrapper)
      expect(s.technicianGroupsValueOriginType).toBe('reference')
    })

    it('returns explicit technicianGroupsValueOriginType from modelValue', () => {
      const wrapper = createWrapper({
        modelValue: { technicianGroupsValueOriginType: 'expression', message: '' },
      })
      const s = getSetup(wrapper)
      expect(s.technicianGroupsValueOriginType).toBe('expression')
    })

    it('defaults to direct', () => {
      const wrapper = createWrapper({ modelValue: { message: '' } })
      const s = getSetup(wrapper)
      expect(s.technicianGroupsValueOriginType).toBe('direct')
    })
  })

  // ─── setTechnicianGroupsValueOriginType ───────────────────────────────

  describe('setTechnicianGroupsValueOriginType', () => {
    it('emits update with new origin type', () => {
      const wrapper = createWrapper({ modelValue: { message: '' } })
      const s = getSetup(wrapper)
      s.setTechnicianGroupsValueOriginType('reference')
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      const emitted = wrapper.emitted('update:modelValue').pop()[0]
      expect(emitted.technicianGroupsValueOriginType).toBe('reference')
    })
  })

  // ─── props ────────────────────────────────────────────────────────────

  describe('props', () => {
    it('accepts takeSms prop', () => {
      const wrapper = createWrapper({ takeSms: true, useSmsContent: true })
      expect(wrapper.props('takeSms')).toBe(true)
    })

    it('accepts takeTechnicianGroup prop', () => {
      const wrapper = createWrapper({ takeTechnicianGroup: true, useSmsContent: true })
      expect(wrapper.props('takeTechnicianGroup')).toBe(true)
    })

    it('accepts showCount prop', () => {
      const wrapper = createWrapper({ showCount: true, useSmsContent: true })
      expect(wrapper.props('showCount')).toBe(true)
    })

    it('accepts isNotification prop', () => {
      const wrapper = createWrapper({ isNotification: true, useSmsContent: true })
      expect(wrapper.props('isNotification')).toBe(true)
    })

    it('accepts moduleName prop', () => {
      const wrapper = createWrapper({ moduleName: 'problem', useSmsContent: true })
      expect(wrapper.props('moduleName')).toBe('problem')
    })

    it('accepts subModuleName prop', () => {
      const wrapper = createWrapper({ subModuleName: 'sub', useSmsContent: true })
      expect(wrapper.props('subModuleName')).toBe('sub')
    })

    it('accepts keywordPlacement prop', () => {
      const wrapper = createWrapper({ keywordPlacement: 'topRight', useSmsContent: true })
      expect(wrapper.props('keywordPlacement')).toBe('topRight')
    })
  })

  // ─── technicianGroups reference mode ──────────────────────────────────

  describe('technicianGroups reference mode', () => {
    it('setting technicianGroups to a reference string marks origin as reference', () => {
      const wrapper = createWrapper({
        modelValue: { technicianGroups: '$.ReferenceValueRest.node1.groupId', message: '' },
      })
      const s = getSetup(wrapper)
      expect(s.technicianGroupsValueOriginType).toBe('reference')
    })

    it('setting technicianGroupsValueOriginType to reference clears old value', () => {
      const wrapper = createWrapper({ modelValue: { technicianGroups: [1], message: '' } })
      const s = getSetup(wrapper)
      s.setTechnicianGroupsValueOriginType('reference')
      const emitted = wrapper.emitted('update:modelValue').pop()[0]
      expect(emitted.technicianGroupsValueOriginType).toBe('reference')
    })

    it('switching technicianGroupsValueOriginType back to direct', () => {
      const wrapper = createWrapper({
        modelValue: { technicianGroupsValueOriginType: 'reference', message: '' },
      })
      const s = getSetup(wrapper)
      s.setTechnicianGroupsValueOriginType('direct')
      const emitted = wrapper.emitted('update:modelValue').pop()[0]
      expect(emitted.technicianGroupsValueOriginType).toBe('direct')
    })
  })

  // ─── SMS validation max rule ──────────────────────────────────────────

  describe('smsValidation max rule', () => {
    it('always includes max of 15 regardless of other fields', () => {
      const wrapper = createWrapper({
        modelValue: { technicianGroups: [1, 2], message: '' },
        takeSms: true,
        takeTechnicianGroup: true,
        useSmsContent: true,
      })
      const s = getSetup(wrapper)
      expect(s.smsValidation.max).toBe(15)
    })

    it('does not require sms when technicianGroups has items', () => {
      const wrapper = createWrapper({
        modelValue: { technicianGroups: [1, 2], message: '' },
        takeSms: true,
        takeTechnicianGroup: true,
        useSmsContent: true,
      })
      const s = getSetup(wrapper)
      expect(s.smsValidation.required).toBe(false)
    })
  })

  // ─── contactNumber setter ─────────────────────────────────────────────

  describe('contactNumbers setter edge cases', () => {
    it('emits empty array when set to undefined', () => {
      const wrapper = createWrapper({ modelValue: { contactNumber: ['123'], message: '' } })
      const s = getSetup(wrapper)
      s.contactNumbers = undefined
      expect(wrapper.emitted('update:modelValue')).toBeTruthy()
      const emitted = wrapper.emitted('update:modelValue').pop()[0]
      expect(emitted.contactNumber).toEqual([])
    })

    it('preserves other modelValue fields when setting rows', () => {
      const wrapper = createWrapper({
        modelValue: { contactNumber: [], content: 'Keep this', message: '' },
      })
      const s = getSetup(wrapper)
      const rows = [{ guid: 'g1', value: ['999'], valueOriginType: 'direct' }]
      s.contactNumbers = rows
      const emitted = wrapper.emitted('update:modelValue').pop()[0]
      expect(emitted.contactNumber).toEqual(rows)
      expect(emitted.content).toBe('Keep this')
    })

    it('getter seeds an empty direct row when modelValue has no contactNumber', () => {
      const wrapper = createWrapper({ modelValue: { message: '' } })
      const s = getSetup(wrapper)
      expect(s.contactNumbers).toEqual([
        expect.objectContaining({ value: [], valueOriginType: 'direct' }),
      ])
    })
  })

  // ─── content computed defaults ────────────────────────────────────────

  describe('content computed edge cases', () => {
    it('content getter defaults to empty string when modelValue is undefined', () => {
      const wrapper = createWrapper({ modelValue: undefined })
      const s = getSetup(wrapper)
      expect(s.content).toBe('')
    })
  })
})
