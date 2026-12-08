import { describe, it, expect, vi } from 'vitest'
import { shallowMount } from '@vue/test-utils'

// Every inputType arm binds `v-model="selectedValue"` on its picker. Those
// inline setter closures only execute when the picker emits, so without this
// file ~110 of them are never run — which is the whole statement/function gap
// on this component.

vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@data/operator', () => ({ currentDateSupportedOperators: ['between', 'not_between'] }))
vi.mock('@constants', () => ({ default: {} }))

import ValueInput from '../_base-value-input.vue'

// Types whose v-model targets a property of the value object
// (`v-model="selectedValue.value"`) rather than the value itself — they mutate
// in place instead of emitting, so they are asserted separately below.
const OBJECT_VALUE_TYPES = ['notifyBeforeHours']

const SIMPLE_TYPES = [
  'affectedServices',
  'aiSentiment',
  'approvalModuleSelector',
  'approvalStatus',
  'architecture',
  'assetCondition',
  'assetGroup',
  'assetHardware',
  'assetMovementStatus',
  'assetType',
  'associatedBaseline',
  'attachment',
  'attachmentField',
  'boolean',
  'businessService',
  'bytes',
  'category',
  'ciGroup',
  'ciType',
  'company',
  'computer_group',
  'contract',
  'contractStatus',
  'contractType',
  'costCenter',
  'credentialProfile',
  'currency',
  'date',
  'dateTime',
  'dateTimeVariable',
  'dateVariable',
  'department',
  'dependent',
  'deploymentPolicy',
  'description',
  'digitalSignatureApprovalStatus',
  'dropdown',
  'duration',
  'durationCalender',
  'emailReadConfig',
  'eoslStatus',
  'estimatedTime',
  'facebookMessengerAppConfig',
  'feedback',
  'fileServer',
  'flotoManagedModels',
  'glCode',
  'hardwareAssetPicker',
  'hz',
  'impact',
  'installationStatus',
  'known_error',
  'leaveType',
  'location',
  'manufacturer',
  'mobileDeviceType',
  'movementType',
  'multiSelectDropdown',
  'multiStringValue',
  'nature_of_problem',
  'number',
  'objectGroup',
  'objectOrigin',
  'osapplication',
  'osImage',
  'packages',
  'patchType',
  'poller',
  'priority',
  'product',
  'projectStatus',
  'projectType',
  'reasonType',
  'registry_template',
  'releaseType',
  'remoteOffice',
  'requester',
  'requesterEmail',
  'requesterid',
  'resolutionDueLevel',
  'responseDueLevel',
  'returnableType',
  'richtextarea',
  'riskType',
  'role',
  'salvageValueType',
  'service_catalog',
  'service_category',
  'slaStatus',
  'softwareLicenceType',
  'softwareSuite',
  'softwareType',
  'source',
  'ssoConfig',
  'status',
  'supportLevel',
  'supportPortal',
  'swCategory',
  'tags',
  'taskDependencyStage',
  'taskStatus',
  'technician_from',
  'technician_group',
  'technicianGroup',
  'template',
  'timezone',
  'transition_model',
  'transitionModel',
  'urgency',
  'user_group',
  'userGroup',
  'vendor',
  'warrantySync',
]

const factory = (inputType, props = {}) =>
  shallowMount(ValueInput, { props: { inputType, options: [], ...props } })

// shallowMount renders exactly the one arm whose condition matched. Globally
// stubbed components come out as `.stub-<Name>`; locally imported ones get
// VTU's own `<x-stub>` tag.
const renderedPicker = (w) => {
  const html = w.html()
  const stubClass = (html.match(/\b(stub-[A-Za-z]+)/) || [])[1]
  if (stubClass) return w.findComponent('.' + stubClass)
  const autoTag = (html.match(/<([a-z0-9-]+-stub)\b/) || [])[1]
  return autoTag ? w.findComponent(autoTag) : null
}

describe('FlotoValueInput — every arm renders a control', () => {
  it.each(SIMPLE_TYPES)('renders a control for %s', (inputType) => {
    expect(renderedPicker(factory(inputType))).toBeDefined()
  })
})

describe('FlotoValueInput — every arm writes its selection back', () => {
  it.each(SIMPLE_TYPES)('emits update:modelValue and change for %s', async (inputType) => {
    const w = factory(inputType)
    await renderedPicker(w).vm.$emit('update:modelValue', 'picked')
    expect(w.emitted('update:modelValue')[0]).toEqual(['picked'])
    expect(w.emitted('change')[0]).toEqual(['picked'])
  })
})

describe('FlotoValueInput — object-valued arms', () => {
  it.each(OBJECT_VALUE_TYPES)('mutates the value object in place for %s', async (inputType) => {
    const modelValue = { value: 1, timeUnit: 'hours' }
    const w = factory(inputType, { modelValue })
    await renderedPicker(w).vm.$emit('update:modelValue', 9)
    expect(modelValue.value).toBe(9)
  })

  it('carries the unit alongside the number', async () => {
    const modelValue = { value: 1, timeUnit: 'hours' }
    const w = factory('notifyBeforeHours', { modelValue })
    await renderedPicker(w).vm.$emit('update:timeUnit', 'days')
    expect(modelValue.timeUnit).toBe('days')
  })
})

describe('FlotoValueInput — value resolution', () => {
  it('prefers modelValue over the legacy value prop', () => {
    const w = factory('dropdown', { modelValue: 'a', value: 'b' })
    expect(w.vm.$.setupState.currentValue).toBe('a')
  })

  it('falls back to the legacy value prop', () => {
    expect(factory('dropdown', { value: 'b' }).vm.$.setupState.currentValue).toBe('b')
  })

  it('prefers modelValue even when it is falsy but defined', () => {
    expect(factory('dropdown', { modelValue: 0, value: 'b' }).vm.$.setupState.currentValue).toBe(0)
  })

  // slaStatus stores "not violated" as the string 'false' so the dropdown can
  // key on it; a real boolean false would not match the option.
  it.each([
    [false, 'a boolean false'],
    ['false', 'the string false'],
  ])('normalises %s to the string form for slaStatus (%s)', (modelValue) => {
    expect(factory('slaStatus', { modelValue }).vm.$.setupState.selectedValue).toBe('false')
  })

  it('leaves a truthy slaStatus untouched', () => {
    expect(factory('slaStatus', { modelValue: true }).vm.$.setupState.selectedValue).toBe(true)
  })

  it('does not normalise false for any other type', () => {
    expect(factory('dropdown', { modelValue: false }).vm.$.setupState.selectedValue).toBe(false)
  })
})

describe('FlotoValueInput — selection passthrough', () => {
  it('reports a chosen option upward', () => {
    const w = factory('dropdown')
    w.vm.$.setupState.handleSelected({ key: 1, text: 'One' })
    expect(w.emitted('selected')[0]).toEqual([{ key: 1, text: 'One' }])
  })

  it('stays quiet when the picker reports nothing', () => {
    const w = factory('dropdown')
    w.vm.$.setupState.handleSelected(undefined)
    expect(w.emitted('selected')).toBeUndefined()
  })
})
