import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'

const mockReleaseTypeOptions = vi.fn(() => [
  { id: 100, key: 100, text: 'Major' },
  { id: 200, key: 200, text: 'Minor' },
  { id: 300, key: 300, text: 'Archived', archived: true },
])
const mockIsReleaseTypeLoaded = vi.fn(() => true)
const fetchReleaseTypes = vi.fn()

vi.mock('@/state/release-type', () => ({
  useReleaseTypeComputed: () => ({
    releaseTypeOptions: {
      get value() {
        return mockReleaseTypeOptions()
      },
    },
    isReleaseTypeLoadedOption: {
      get value() {
        return mockIsReleaseTypeLoaded()
      },
    },
  }),
  useReleaseTypeMethods: () => ({ fetchReleaseTypes }),
}))

vi.mock('@/modules/release-management/api/release-type-api', () => ({
  getReleaseTypesApi: vi.fn(() => Promise.resolve({ items: [] })),
}))

vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(() => ({})),
}))

import ReleaseTypePicker from '@components/data-picker/release-type-picker.vue'

describe('ReleaseTypePicker — methods', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockIsReleaseTypeLoaded.mockReturnValue(true)
  })

  const wrap = (props = {}, attrs = {}) =>
    mount(ReleaseTypePicker, { props, attrs })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('options filters archived', () => {
    const opts = wrap().vm.$.setupState.options
    expect(opts.every((o) => !o.archived)).toBe(true)
  })

  it('options includes disabled selectedOptions not in filteredOptions', () => {
    // Set modelValue that matches an archived option (so it goes into selectedOptions)
    const w = wrap({ modelValue: 300 })
    const opts = w.vm.$.setupState.options
    // 300 was archived so it should be re-added
    expect(opts.find((o) => o.id === 300)).toBeDefined()
  })

  it('handleUpdate emits update:modelValue', () => {
    const w = wrap()
    w.vm.$.setupState.handleUpdate(100)
    expect(w.emitted('update:modelValue')[0]).toEqual([100])
  })

  it('setDefaultValue assigns first option when mandatory', async () => {
    const w = wrap({ mandatory: true })
    await w.vm.$.setupState.setDefaultValue()
    await new Promise((r) => setTimeout(r, 0))
    expect(w.emitted('update:modelValue')).toBeTruthy()
  })

  it('setDefaultValue does nothing without mandatory', () => {
    const w = wrap()
    w.vm.$.setupState.setDefaultValue()
    expect(w.emitted('update:modelValue')).toBeFalsy()
  })

  it('setDefaultValue does nothing if modelValue exists', () => {
    const w = wrap({ mandatory: true, modelValue: 100 })
    w.vm.$.setupState.setDefaultValue()
    expect(w.emitted('update:modelValue')).toBeFalsy()
  })

  it('fetchMissingItems calls API', async () => {
    const { getReleaseTypesApi } = await import('@/modules/release-management/api/release-type-api')
    getReleaseTypesApi.mockResolvedValueOnce({ items: [{ id: 999, archived: true }] })
    const w = wrap()
    await w.vm.$.setupState.fetchMissingItems([999])
    expect(getReleaseTypesApi).toHaveBeenCalled()
  })

  it('fetchMissingItems no-op when not loaded', async () => {
    mockIsReleaseTypeLoaded.mockReturnValue(false)
    const { getReleaseTypesApi } = await import('@/modules/release-management/api/release-type-api')
    getReleaseTypesApi.mockClear()
    const w = wrap()
    await w.vm.$.setupState.fetchMissingItems([999])
    expect(getReleaseTypesApi).not.toHaveBeenCalled()
  })

  it('fetchMissingItems no-op when missingItems empty', async () => {
    const { getReleaseTypesApi } = await import('@/modules/release-management/api/release-type-api')
    getReleaseTypesApi.mockClear()
    const w = wrap()
    await w.vm.$.setupState.fetchMissingItems([])
    expect(getReleaseTypesApi).not.toHaveBeenCalled()
  })

  it('onMounted calls fetchReleaseTypes when not loaded', () => {
    mockIsReleaseTypeLoaded.mockReturnValueOnce(false)
    wrap()
    expect(fetchReleaseTypes).toHaveBeenCalled()
  })

  it('emits unassignedValue when validateArchivedValue and missing items', async () => {
    const w = wrap({ modelValue: 999, validateArchivedValue: true })
    await new Promise((r) => setTimeout(r, 0))
    const emits = w.emitted('update:modelValue')
    expect(emits).toBeTruthy()
  })
})
