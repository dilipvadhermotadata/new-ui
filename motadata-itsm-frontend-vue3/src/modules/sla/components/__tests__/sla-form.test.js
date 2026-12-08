import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification: vi.fn() }),
}))
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    SERVICE_CATALOG: 'service_catalog',
  },
}))
vi.mock('../helpers/utils', () => ({
  getValidationRulesForResponseTime: vi.fn((unit) => {
    if (unit === 'minutes') return { min_value: 5, max_value: 525600 }
    if (unit === 'hours') return { min_value: 1, max_value: 8760 }
    if (unit === 'days') return { min_value: 1, max_value: 365 }
    return {}
  }),
  availableModules: ['request', 'problem', 'change', 'release'],
}))
vi.mock('@components/qualification/qualification-list.vue', () => ({
  default: { template: '<div />', name: 'QualificationList' },
}))
vi.mock('@components/data-picker/vendor-picker.vue', () => ({
  default: { template: '<div />', name: 'VendorPicker' },
}))
vi.mock('../escalation-input-list.vue', () => ({
  default: { template: '<div />', name: 'EscalationInputList' },
}))
vi.mock('../ola-config-input-list.vue', () => ({
  default: { template: '<div />', name: 'OlaConfigInputList' },
}))
vi.mock('../penalty-input-list.vue', () => ({
  default: { template: '<div />', name: 'PenaltyInputList' },
}))

import { shallowMount } from '@vue/test-utils'
import SlaForm from '../sla-form.vue'

const defaultSla = {
  moduleName: 'request',
  slaType: 'sla_and_ola',
  responseTimeUnit: 'days',
  resolutionTimeUnit: 'days',
  operational_hours_type: 'calendar_hours',
  qualifications: { groups: [], operators: [] },
  resolutionEscalations: [],
  resolutionPenalty: [],
  responseEscalations: [],
  responsePenalty: [],
  olaConfigs: [],
  olaEnabled: false,
  olaEscalations: [],
  olaPenalty: [],
}

function mount(props = {}) {
  return shallowMount(SlaForm, {
    props: {
      defaultValue: defaultSla,
      supportData: { qualifications: [], actions: [] },
      processing: false,
      backRoute: { name: 'admin.sla' },
      ...props,
    },
  })
}

describe('SlaForm', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders without error', () => {
    expect(mount().exists()).toBe(true)
  })

  it('showModuleSelection is true for request module', () => {
    const wrapper = mount()
    expect(wrapper.vm.showModuleSelection).toBe(true)
  })

  it('showModuleSelection is false for service_catalog module', () => {
    const wrapper = mount({ defaultValue: { ...defaultSla, moduleName: 'service_catalog' } })
    expect(wrapper.vm.showModuleSelection).toBe(false)
  })

  it('responseTimeValidations includes required and nonzero', () => {
    const wrapper = mount()
    expect(wrapper.vm.responseTimeValidations.required).toBe(true)
    expect(wrapper.vm.responseTimeValidations.nonzero).toBe(true)
  })

  it('responseTimeValidations includes correct range for days', () => {
    const wrapper = mount({ defaultValue: { ...defaultSla, responseTimeUnit: 'days' } })
    expect(wrapper.vm.responseTimeValidations.min_value).toBe(1)
    expect(wrapper.vm.responseTimeValidations.max_value).toBe(365)
  })

  it('resolutionTimeValidations includes required and nonzero', () => {
    const wrapper = mount()
    expect(wrapper.vm.resolutionTimeValidations.required).toBe(true)
    expect(wrapper.vm.resolutionTimeValidations.nonzero).toBe(true)
  })

  it('qualificationOptions returns supportData.qualifications', () => {
    const qualifications = [{ id: 1 }]
    const wrapper = mount({ supportData: { qualifications, actions: [] } })
    expect(wrapper.vm.qualificationOptions).toEqual(qualifications)
  })

  // Improvement 50439: parent-id lets a deleted catalog item field resolve by name.
  it.each([
    [{ parentId: 3 }, {}, 3],
    [{}, { parentId: 4 }, 4],
  ])('passes the catalog item id to the conditions (%o, %o)', (sla, props, expected) => {
    const wrapper = mount({ defaultValue: { ...defaultSla, ...sla }, ...props })
    const list = wrapper.findComponent({ name: 'QualificationList' })
    expect(list.vm.$attrs['parent-id'] ?? list.vm.$attrs.parentId).toBe(expected)
  })

  it('actionOptions returns supportData.actions', () => {
    const actions = [{ id: 1, name: 'Email' }]
    const wrapper = mount({ supportData: { qualifications: [], actions } })
    expect(wrapper.vm.actionOptions).toEqual(actions)
  })

  it('olaEnabledValidations has required false when olaEnabled is false', () => {
    const wrapper = mount()
    expect(wrapper.vm.olaEnabledValidations.required).toBe(false)
  })

  it('olaEnabledValidations has required true when olaEnabled is true', () => {
    const wrapper = mount({ defaultValue: { ...defaultSla, olaEnabled: true } })
    expect(wrapper.vm.olaEnabledValidations.required).toBe(true)
  })

  it('triggerSubmit calls flotoFormRef.submit if ref is set', () => {
    const wrapper = mount()
    const mockSubmit = vi.fn()
    wrapper.vm.flotoFormRef = { submit: mockSubmit }
    wrapper.vm.triggerSubmit()
    expect(mockSubmit).toHaveBeenCalled()
  })

  it('triggerSubmit does not throw when flotoFormRef is null', () => {
    const wrapper = mount()
    wrapper.vm.flotoFormRef = null
    expect(() => wrapper.vm.triggerSubmit()).not.toThrow()
  })

  it('resetFormData clears escalations and penalties', () => {
    const wrapper = mount({
      defaultValue: {
        ...defaultSla,
        resolutionEscalations: [{ guid: 'a' }],
        responseEscalations: [{ guid: 'b' }],
      },
    })
    wrapper.vm.resetFormData()
    expect(wrapper.vm.sla.resolutionEscalations).toEqual([])
    expect(wrapper.vm.sla.responseEscalations).toEqual([])
    expect(wrapper.vm.sla.resolutionPenalty).toEqual([])
    expect(wrapper.vm.sla.responsePenalty).toEqual([])
  })

  it('resetFormData clears qualification groups and operators', () => {
    const wrapper = mount()
    wrapper.vm.sla.qualifications = { groups: [{ id: 1 }], operators: ['and'] }
    wrapper.vm.resetFormData()
    expect(wrapper.vm.sla.qualifications.groups).toEqual([])
    expect(wrapper.vm.sla.qualifications.operators).toEqual([])
  })

  it('resetFormData emits module-change event', () => {
    const wrapper = mount()
    wrapper.vm.resetFormData()
    expect(wrapper.emitted('module-change')).toBeTruthy()
  })

  it('handleChange merges partial change into sla', () => {
    const wrapper = mount()
    wrapper.vm.handleChange({ responseTime: 5 })
    expect(wrapper.vm.sla.responseTime).toBe(5)
  })
})

// Bug 50369: this page's condition pickers mount at document.body, and Ant never
// repositions a body-mounted overlay when an inner scroll region scrolls.
describe('scroll viewport popup tracking (Bug 50369)', () => {
  it('keeps v-floto-popup-scroll on the scroll view', () => {
    const source = readFileSync(
      resolve(process.cwd(), 'src/modules/sla/components/sla-form.vue'),
      'utf-8'
    )
    expect(source).toMatch(/<FlotoScrollView[^>]*v-floto-popup-scroll/)
  })
})
