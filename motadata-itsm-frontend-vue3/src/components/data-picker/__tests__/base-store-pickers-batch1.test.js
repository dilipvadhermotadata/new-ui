import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

vi.mock('@/state/change-type', () => ({
  useChangeTypeComputed: () => ({
    changeTypeOptions: {
      value: [
        { key: 'standard', text: 'Standard', id: 1 },
        { key: 'normal', text: 'Normal', id: 2 },
      ],
    },
    isChangeTypeLoaded: { value: true },
  }),
  useChangeTypeMethods: () => ({ fetchChangeTypes: vi.fn() }),
}))

vi.mock('@/state/risk-type', () => ({
  useRiskTypeComputed: () => ({
    riskTypeOptions: {
      value: [
        { key: 'low', text: 'Low', id: 1 },
        { key: 'high', text: 'High', id: 2 },
      ],
    },
    isRiskTypeLoadedOption: { value: true },
  }),
  useRiskTypeMethods: () => ({ fetchRiskTypes: vi.fn() }),
}))

vi.mock('@/state/reason-type', () => ({
  useReasonTypeComputed: () => ({
    reasonTypeOptions: { value: [{ key: 'hardware', text: 'Hardware', id: 1 }] },
    isReasonTypeLoadedOption: { value: true },
  }),
  useReasonTypeMethods: () => ({ fetchReasonTypes: vi.fn() }),
}))

vi.mock('@/state/project-type', () => ({
  useProjectTypeComputed: () => ({
    projectTypeOptions: { value: [{ key: 'waterfall', text: 'Waterfall', id: 1 }] },
    isProjectTypeLoadedOption: { value: true },
  }),
  useProjectTypeMethods: () => ({ fetchProjectTypes: vi.fn() }),
}))

vi.mock('@/state/task', () => ({
  useTaskComputed: () => ({
    taskTypeOptions: {
      value: [
        { key: 'impl', text: 'Implementation', systemName: 'Implementation' },
        { key: 'review', text: 'Review', systemName: 'Review' },
        { key: 'approval', text: 'Approval', systemName: 'Approval' },
      ],
    },
  }),
  useTaskMethods: () => ({ initTaskType: () => {} }),
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(),
}))

vi.mock('@/modules/change-management/change-management-api', () => ({
  getChangeTypesApi: vi.fn().mockResolvedValue({ items: [] }),
  getRiskTypesApi: vi.fn().mockResolvedValue({ items: [] }),
  getReasonTypesApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@/modules/project-management/project-management-api', () => ({
  getProjectTypesApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('@/utils/value', () => ({
  getDropdownItemValue: (u) => u.id || u.key,
}))

import ChangeTypePicker from '@components/data-picker/_base-change-type-picker.vue'
import RiskTypePicker from '@components/data-picker/_base-risk-type-picker.vue'
import ReasonTypePicker from '@components/data-picker/_base-reason-type-picker.vue'
import ProjectTypePicker from '@components/data-picker/_base-project-type-picker.vue'
import TaskTypePicker from '@components/data-picker/_base-task-type-picker.vue'
import {
  getChangeTypesApi,
  getReasonTypesApi,
} from '@/modules/change-management/change-management-api'

describe('ChangeTypePicker', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('renders and has options', () => {
    const w = mount(ChangeTypePicker, { props: { modelValue: undefined } })
    expect(w.exists()).toBe(true)
    expect(w.vm.$.setupState.options).toHaveLength(2)
  })

  it('filters archived options', () => {
    const w = mount(ChangeTypePicker, { props: { modelValue: undefined } })
    expect(w.vm.$.setupState.options.every((o) => !o.archived)).toBe(true)
  })
})

describe('RiskTypePicker', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('renders and has options', () => {
    const w = mount(RiskTypePicker, { props: { modelValue: undefined } })
    expect(w.exists()).toBe(true)
    expect(w.vm.$.setupState.options).toHaveLength(2)
  })

  it('emits update:modelValue on handleUpdate', () => {
    const w = mount(RiskTypePicker, { props: { modelValue: undefined } })
    w.vm.$.setupState.handleUpdate('high')
    expect(w.emitted('update:modelValue')[0][0]).toBe('high')
  })
})

describe('ReasonTypePicker', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('renders and has options', () => {
    const w = mount(ReasonTypePicker, { props: { modelValue: undefined } })
    expect(w.exists()).toBe(true)
    expect(w.vm.$.setupState.options).toHaveLength(1)
  })
})

describe('ProjectTypePicker', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('renders and has options', () => {
    const w = mount(ProjectTypePicker, { props: { modelValue: undefined } })
    expect(w.exists()).toBe(true)
    expect(w.vm.$.setupState.options).toHaveLength(1)
  })
})

describe('TaskTypePicker', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('renders and has options', () => {
    const w = mount(TaskTypePicker, { props: { modelValue: undefined } })
    expect(w.exists()).toBe(true)
    expect(w.vm.$.setupState.options).toHaveLength(3)
  })

  it('filters excludedTypes', () => {
    const w = mount(TaskTypePicker, {
      props: { modelValue: undefined, excludedTypes: ['approval'] },
    })
    expect(w.vm.$.setupState.options).toHaveLength(2)
    expect(w.vm.$.setupState.options.find((o) => o.systemName === 'Approval')).toBeUndefined()
  })

  it('emits update:model-value on handleUpdate', () => {
    const w = mount(TaskTypePicker, { props: { modelValue: undefined } })
    w.vm.$.setupState.handleUpdate('review')
    expect(w.emitted('update:model-value')[0][0]).toBe('review')
  })
})

// TFS-50965: an extra option (the condition builder's None) picked after mount re-fires the value
// watcher, where getCurrentInstance() was null, so it read as missing and was fetched.
describe.each([
  ['ChangeTypePicker', ChangeTypePicker, getChangeTypesApi],
  ['ReasonTypePicker', ReasonTypePicker, getReasonTypesApi],
])('%s — an extra option picked after mount', (_, Picker, api) => {
  beforeEach(() => {
    setActivePinia(createPinia())
    api.mockClear()
  })

  it('is not fetched as a missing item', async () => {
    const w = mount(Picker, {
      props: { modelValue: [1] },
      attrs: { 'additional-options': [{ id: 0, key: 0, text: 'None' }] },
    })

    await w.setProps({ modelValue: [1, 0] })
    await flushPromises()

    expect(api).not.toHaveBeenCalled()
  })
})
