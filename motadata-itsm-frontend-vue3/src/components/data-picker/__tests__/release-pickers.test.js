import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

// === ReleaseReasonType ===
const mockReleaseReasonTypeOptions = vi.fn(() => [
  { id: 1, key: 1, text: 'Reason A' },
  { id: 2, key: 2, text: 'Reason B', archived: true },
])
const mockIsReleaseReasonTypeLoaded = vi.fn(() => true)

vi.mock('@/state/release-reason-type/helpers', () => ({
  useReleaseReasonTypeComputed: () => ({
    releaseReasonTypeOptions: { get value() { return mockReleaseReasonTypeOptions() } },
    isReleaseReasonTypeLoadedOption: { get value() { return mockIsReleaseReasonTypeLoaded() } },
  }),
  useReleaseReasonTypeMethods: () => ({
    fetchReleaseReasonTypes: vi.fn(),
  }),
}))

vi.mock('@/modules/release-management/api/reason-type-api', () => ({
  getReasonTypesApi: vi.fn(() => Promise.resolve({ items: [] })),
}))

// === ReleaseRiskType ===
const mockReleaseRiskTypeOptions = vi.fn(() => [
  { id: 10, key: 10, text: 'Low Risk' },
  { id: 20, key: 20, text: 'High Risk' },
])
const mockIsReleaseRiskTypeLoaded = vi.fn(() => true)

vi.mock('@/state/release-risk-type/helpers', () => ({
  useReleaseRiskTypeComputed: () => ({
    releaseReleaseRiskTypeOptions: { get value() { return mockReleaseRiskTypeOptions() } },
    isReleaseRiskTypeLoadedOption: { get value() { return mockIsReleaseRiskTypeLoaded() } },
  }),
  useReleaseRiskTypeMethods: () => ({
    fetchReleaseRiskTypes: vi.fn(),
  }),
}))

vi.mock('@/modules/release-management/api/risk-type-api', () => ({
  getRiskTypesApi: vi.fn(() => Promise.resolve({ items: [] })),
}))

// === ReleaseType ===
const mockReleaseTypeOptions = vi.fn(() => [
  { id: 100, key: 100, text: 'Major' },
  { id: 200, key: 200, text: 'Minor' },
])
const mockIsReleaseTypeLoaded = vi.fn(() => true)

vi.mock('@/state/release-type', () => ({
  useReleaseTypeComputed: () => ({
    releaseTypeOptions: { get value() { return mockReleaseTypeOptions() } },
    isReleaseTypeLoadedOption: { get value() { return mockIsReleaseTypeLoaded() } },
  }),
  useReleaseTypeMethods: () => ({
    fetchReleaseTypes: vi.fn(),
  }),
}))

vi.mock('@/modules/release-management/api/release-type-api', () => ({
  getReleaseTypesApi: vi.fn(() => Promise.resolve({ items: [] })),
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(),
}))

import ReleaseReasonTypePicker from '@components/data-picker/release-reason-type-picker.vue'
import ReleaseRiskTypePicker from '@components/data-picker/release-risk-type-picker.vue'
import ReleaseTypePicker from '@components/data-picker/release-type-picker.vue'

describe('ReleaseReasonTypePicker', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount(ReleaseReasonTypePicker).exists()).toBe(true)
  })

  it('filters archived from options', () => {
    const wrapper = mount(ReleaseReasonTypePicker)
    const opts = wrapper.vm.$.setupState.options
    expect(opts.every((o) => !o.archived)).toBe(true)
  })

  it('handleUpdate emits update:modelValue', () => {
    const wrapper = mount(ReleaseReasonTypePicker)
    wrapper.vm.$.setupState.handleUpdate(5)
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([5])
  })
})

describe('ReleaseRiskTypePicker', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount(ReleaseRiskTypePicker).exists()).toBe(true)
  })

  it('options computed returns non-archived items', () => {
    const wrapper = mount(ReleaseRiskTypePicker)
    const opts = wrapper.vm.$.setupState.options
    expect(opts).toHaveLength(2)
  })

  it('handleUpdate emits update:modelValue', () => {
    const wrapper = mount(ReleaseRiskTypePicker)
    wrapper.vm.$.setupState.handleUpdate(10)
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([10])
  })
})

describe('ReleaseTypePicker', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount(ReleaseTypePicker).exists()).toBe(true)
  })

  it('options computed returns non-archived items', () => {
    const wrapper = mount(ReleaseTypePicker)
    const opts = wrapper.vm.$.setupState.options
    expect(opts).toHaveLength(2)
  })

  it('handleUpdate emits update:modelValue', () => {
    const wrapper = mount(ReleaseTypePicker)
    wrapper.vm.$.setupState.handleUpdate(100)
    expect(wrapper.emitted('update:modelValue')[0]).toEqual([100])
  })
})
