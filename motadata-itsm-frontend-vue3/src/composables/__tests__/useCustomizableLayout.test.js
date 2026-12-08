import { describe, it, expect, beforeEach, vi } from 'vitest'
import { nextTick } from 'vue'
import { createPinia, setActivePinia } from 'pinia'

const mockUpdatePreferenceApi = vi.fn().mockResolvedValue({})
vi.mock('@/state/preference/api', () => ({
  getPreferenceApi: vi.fn().mockResolvedValue({}),
  getTenantPreferenceApi: vi.fn().mockResolvedValue({}),
  updatePreferenceApi: (...args) => mockUpdatePreferenceApi(...args),
  updateTenantPreferenceApi: vi.fn().mockResolvedValue({}),
}))

import { useCustomizableLayout } from '@/composables/useCustomizableLayout'
import { usePreferenceStore } from '@/state/preference/preferenceStore'

const SECTIONS = [
  { key: 'sla', view: 'sla_information', label: 'SLA Status' },
  { key: 'fields', view: 'key_information', label: 'Key Information' },
  { key: 'requester', view: 'requester_information', label: 'Requester Information' },
  { key: 'additional', view: 'custom_information', label: 'Request Information' },
]

function seed(moduleName, sections) {
  const store = usePreferenceStore()
  store.$patch((state) => {
    state.preference = {
      ...state.preference,
      modulePreferences: { [moduleName]: { moduleName, sections } },
    }
  })
}

const keys = (order) => order.value.map((s) => s.key)
const savedSections = () =>
  mockUpdatePreferenceApi.mock.calls.at(-1)[0].modulePreferences.request.sections

describe('useCustomizableLayout', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    mockUpdatePreferenceApi.mockClear()
    mockUpdatePreferenceApi.mockResolvedValue({})
  })

  it('defaults to the given section order when the module has no saved sections', () => {
    const { order } = useCustomizableLayout('request', SECTIONS)
    expect(keys(order)).toEqual(['sla', 'fields', 'requester', 'additional'])
  })

  it('orders sections by the saved {view, order} list, whatever order the server lists them in', () => {
    seed('request', [
      { view: 'key_information', order: 2 },
      { view: 'custom_information', order: 1 },
      { view: 'requester_information', order: 4 },
      { view: 'sla_information', order: 3 },
    ])
    const { order, orderIndex } = useCustomizableLayout('request', SECTIONS)
    expect(keys(order)).toEqual(['additional', 'fields', 'sla', 'requester'])
    expect(orderIndex('sla')).toBe(2)
    expect(orderIndex('unknown')).toBe(SECTIONS.length)
  })

  it('appends a section missing from a stale saved order and drops a view no longer rendered', () => {
    seed('request', [
      { view: 'key_information', order: 1 },
      { view: 'removed_section', order: 2 },
      { view: 'custom_information', order: 3 },
    ])
    const { order } = useCustomizableLayout('request', SECTIONS)
    expect(keys(order)).toEqual(['fields', 'additional', 'sla', 'requester'])
  })

  it('setOrder saves the whole list as {view, order} under the module and reflects it at once', async () => {
    const { order, setOrder } = useCustomizableLayout('request', SECTIONS)
    const promise = setOrder(
      [SECTIONS[3], SECTIONS[0], SECTIONS[1], SECTIONS[2]].map((s) => ({
        key: s.key,
        label: s.label,
      }))
    )
    expect(keys(order)[0]).toBe('additional')
    await promise
    expect(savedSections()).toEqual([
      { view: 'custom_information', order: 1 },
      { view: 'sla_information', order: 2 },
      { view: 'key_information', order: 3 },
      { view: 'requester_information', order: 4 },
    ])
  })

  it('rolls the order back when the save fails', async () => {
    mockUpdatePreferenceApi.mockRejectedValueOnce(new Error('offline'))
    const { order, setOrder } = useCustomizableLayout('request', SECTIONS)
    await setOrder(
      [SECTIONS[3], SECTIONS[0], SECTIONS[1], SECTIONS[2]].map((s) => ({
        key: s.key,
        label: s.label,
      }))
    )
    expect(keys(order)).toEqual(['sla', 'fields', 'requester', 'additional'])
  })

  it('resetToDefault saves the default order', async () => {
    seed('request', [
      { view: 'custom_information', order: 1 },
      { view: 'sla_information', order: 2 },
      { view: 'key_information', order: 3 },
      { view: 'requester_information', order: 4 },
    ])
    const { order, defaultOrder, resetToDefault } = useCustomizableLayout('request', SECTIONS)
    expect(keys(order)[0]).toBe('additional')
    await resetToDefault()
    expect(savedSections().map((s) => s.view)).toEqual(SECTIONS.map((s) => s.view))
    expect(defaultOrder().map((s) => s.key)).toEqual(['sla', 'fields', 'requester', 'additional'])
  })

  it('follows a section order saved elsewhere for the same module', async () => {
    const { order } = useCustomizableLayout('request', SECTIONS)
    seed('request', [
      { view: 'requester_information', order: 1 },
      { view: 'sla_information', order: 2 },
      { view: 'key_information', order: 3 },
      { view: 'custom_information', order: 4 },
    ])
    await nextTick()
    expect(keys(order)[0]).toBe('requester')
  })
})
