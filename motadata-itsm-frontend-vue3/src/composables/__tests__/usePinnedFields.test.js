import { describe, it, expect, beforeEach, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import { mount } from '@vue/test-utils'

const mockUpdatePreferenceApi = vi.fn().mockResolvedValue({})
vi.mock('@/state/preference/api', () => ({
  getPreferenceApi: vi.fn().mockResolvedValue({}),
  getTenantPreferenceApi: vi.fn().mockResolvedValue({}),
  updatePreferenceApi: (...args) => mockUpdatePreferenceApi(...args),
  updateTenantPreferenceApi: vi.fn().mockResolvedValue({}),
}))

import { usePinnedFields, toPinKey, toServerPin } from '@/composables/usePinnedFields'
import { usePreferenceStore } from '@/state/preference/preferenceStore'
import { createPinia, setActivePinia } from 'pinia'
import {
  customFieldPinKey,
  useCustomFieldPin,
  activeCustomFieldPinKeys,
} from '@/composables/useCustomFieldPin'
import { applyCustomFieldPin } from '@data/form'
import CustomFieldPinProvider from '@/components/sidebar-v2/custom-field-pin-provider.vue'

const FIELDS = [
  { id: 1, type: 'text', title: 'A' },
  { id: 2, type: 'text', title: 'B' },
  {
    id: 9,
    type: 'section',
    title: 'S',
    fields: [
      { id: 3, type: 'text' },
      { id: 4, type: 'text' },
    ],
  },
]

function seed(moduleName, pinnedFields) {
  const store = usePreferenceStore()
  store.$patch((state) => {
    state.preference = {
      ...state.preference,
      modulePreferences: { [moduleName]: { moduleName, pinnedFields } },
    }
  })
}

const savedPins = (moduleName) =>
  mockUpdatePreferenceApi.mock.calls.at(-1)[0].modulePreferences[moduleName].pinnedFields

describe('usePinnedFields server persistence', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    mockUpdatePreferenceApi.mockClear()
    mockUpdatePreferenceApi.mockResolvedValue({})
  })

  it('maps wire values both ways: field keys stay, numeric-string ids become custom:<id>', () => {
    expect(toPinKey('status')).toBe('status')
    expect(toPinKey('7')).toBe('custom:7')
    expect(toServerPin('status')).toBe('status')
    expect(toServerPin('custom:7')).toBe('7')
    expect(toServerPin('custom:abc')).toBe('custom:abc')
  })

  it('still reads legacy numeric custom field ids as custom:<id>', () => {
    expect(toPinKey(7)).toBe('custom:7')
    seed('request', ['priority', 3])
    expect(usePinnedFields('request').pinned.value).toEqual(['priority', 'custom:3'])
  })

  it('pins nothing until the server has a pin set, then mirrors it', () => {
    expect(usePinnedFields('request').pinned.value).toEqual([])
    seed('request', [])
    expect(usePinnedFields('request').pinned.value).toEqual([])
    seed('request', ['priority', '3'])
    expect(usePinnedFields('request').pinned.value).toEqual(['priority', 'custom:3'])
  })

  it('persists a toggle through the standard preference save with string ids for custom fields', async () => {
    const { togglePin, pinnedCustomFieldKeys, isPinned } = usePinnedFields('request')
    await togglePin('status')
    await togglePin(customFieldPinKey({ id: 2 }))
    expect(isPinned('custom:2')).toBe(true)
    expect(pinnedCustomFieldKeys.value).toEqual(['custom:2'])
    expect(savedPins('request')).toEqual(['status', '2'])
    // not silent: the user sees the usual "Preference saved" toast
    expect(mockUpdatePreferenceApi.mock.calls.at(-1)[1]).toBeUndefined()
    await togglePin('status')
    expect(savedPins('request')).toEqual(['2'])
  })

  it('rolls the pin back when the save fails', async () => {
    mockUpdatePreferenceApi.mockRejectedValueOnce(new Error('offline'))
    const { togglePin, isPinned } = usePinnedFields('request')
    await togglePin('status')
    expect(isPinned('status')).toBe(false)
  })

  it('follows a pin set saved elsewhere for the same module', async () => {
    const { pinned } = usePinnedFields('request')
    seed('request', ['urgency'])
    await nextTick()
    expect(pinned.value).toEqual(['urgency'])
  })
})

describe('usePinnedFields custom-field support', () => {
  it('applyCustomFieldPin splits leaves by mode and drops emptied sections', () => {
    const isPinned = (key) => ['custom:2', 'custom:3'].includes(key)
    expect(applyCustomFieldPin(FIELDS, null)).toBe(FIELDS)
    expect(applyCustomFieldPin(FIELDS, { mode: 'pinned', isPinned })).toEqual([
      FIELDS[1],
      { ...FIELDS[2], fields: [{ id: 3, type: 'text' }] },
    ])
    expect(applyCustomFieldPin(FIELDS, { mode: 'unpinned', isPinned })).toEqual([
      FIELDS[0],
      { ...FIELDS[2], fields: [{ id: 4, type: 'text' }] },
    ])
  })

  it('activeCustomFieldPinKeys drops keys the form has no field for, looking inside sections', () => {
    const keys = ['custom:1', 'custom:3', 'custom:99']
    expect(activeCustomFieldPinKeys(keys, FIELDS)).toEqual(['custom:1', 'custom:3'])
    expect(activeCustomFieldPinKeys(keys, [])).toEqual([])
  })

  it('CustomFieldPinProvider provides mode + pin callbacks to descendants', () => {
    let seen
    const Child = defineComponent({
      setup() {
        seen = useCustomFieldPin()
        return () => h('i')
      },
    })
    const togglePin = (key) => (seen.last = key)
    mount(CustomFieldPinProvider, {
      props: { mode: 'pinned', isPinned: (k) => k === 'custom:1', togglePin },
      slots: { default: () => h(Child) },
    })
    expect(seen.mode).toBe('pinned')
    expect(seen.isPinned('custom:1')).toBe(true)
    seen.togglePin('custom:7')
    expect(seen.last).toBe('custom:7')
  })

  it('useCustomFieldPin is null outside a provider', () => {
    let seen = 'unset'
    mount(
      defineComponent({
        setup() {
          seen = useCustomFieldPin()
          return () => h('i')
        },
      })
    )
    expect(seen).toBeNull()
  })
})
