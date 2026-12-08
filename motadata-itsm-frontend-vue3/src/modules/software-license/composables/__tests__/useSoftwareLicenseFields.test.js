import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `ta:${v}` }))
vi.mock('@/utils/popup', () => ({ popupAtBody: () => document.body }))
vi.mock('@/components/data-picker/product-picker.vue', () => ({
  default: { name: 'ProductPicker', template: '<div />' },
}))
vi.mock('@/components/data-picker/software-license-type-picker.vue', () => ({
  default: { name: 'SoftwareLicenseTypePicker', template: '<div />' },
}))

import { useSoftwareLicenseFields } from '@/modules/software-license/composables/useSoftwareLicenseFields'

function makeProps(overrides = {}) {
  return { resource: { id: 1 }, moduleName: 'software_license', disabled: false, ...overrides }
}

function makeApi(props, opts = {}) {
  return useSoftwareLicenseFields(props, {
    emit: vi.fn(),
    searchQuery: ref(''),
    isPinned: () => false,
    ...opts,
  })
}

describe('useSoftwareLicenseFields — field table', () => {
  it('exposes the prototype fields in order, each with a label and a component', () => {
    const api = makeApi(makeProps())
    expect(api.unpinnedFieldKeys.value).toEqual([
      'productId',
      'licenceTypeId',
      'createdBy',
      'createdAt',
    ])
    api.unpinnedFieldKeys.value.forEach((key) => {
      expect(api.fieldLabel(key), key).toBeTruthy()
      expect(api.fieldComponent(key), key).toBeTruthy()
    })
  })

  it('keeps the product read-only, as the legacy primary row did', () => {
    const props = makeApi(makeProps({ resource: { id: 1, productId: 4 } })).fieldProps('productId')
    expect(props).toMatchObject({ modelValue: 4, disabled: true, textOnly: true })
  })

  it('pairs the created date with a timeago sub-line', () => {
    const api = makeApi(makeProps({ resource: { id: 1, createdAt: 222 } }))
    expect(api.fieldProps('createdAt')).toEqual({ text: 'dt:222', subText: 'ta:222' })
    expect(makeApi(makeProps()).fieldProps('createdAt').text).toBe('---')
  })

  it('groups the fields into key and system with nothing behind "View more"', () => {
    const sections = makeApi(makeProps()).unpinnedFieldKeysBySection.value
    expect(sections.key).toEqual(['productId', 'licenceTypeId'])
    expect(sections.more).toEqual([])
    expect(sections.system).toEqual(['createdBy', 'createdAt'])
  })
})

describe('useSoftwareLicenseFields — license type change', () => {
  const select = (option, resource = { id: 1, licenceTypeId: 2 }, disabled = false) => {
    const emit = vi.fn()
    const api = makeApi(makeProps({ resource, disabled }), { emit })
    api.fieldProps('licenceTypeId').onSelected(option)
    return emit
  }

  it('saves the picked type', () => {
    const emit = select({ id: 5, systemName: 'Volume Users' })
    expect(emit).toHaveBeenCalledWith('update:model-value', { licenceTypeId: 5 })
  })

  it('pins the purchase count to 1 for the single-seat types', () => {
    ;['Single Machine', 'Node Locked', 'Single User', 'OEM'].forEach((systemName) => {
      const emit = select({ id: 9, systemName })
      expect(emit, systemName).toHaveBeenCalledWith('update:model-value', {
        licenceTypeId: 9,
        purchaseCount: 1,
      })
    })
  })

  it('falls back to the option name when it carries no systemName', () => {
    const emit = select({ id: 9, name: 'OEM' })
    expect(emit.mock.calls[0][1].purchaseCount).toBe(1)
  })

  // The picker fires `selected` for the value it mounts with.
  it('ignores the current type and an empty selection', () => {
    expect(select({ id: 2, systemName: 'OEM' })).not.toHaveBeenCalled()
    expect(select(undefined)).not.toHaveBeenCalled()
  })

  it('disables the picker on a disabled license', () => {
    const api = makeApi(makeProps({ disabled: true }))
    expect(api.fieldProps('licenceTypeId').disabled).toBe(true)
    expect(api.fieldProps('licenceTypeId').placeholder).toBe('---')
  })
})

describe('useSoftwareLicenseFields — search, pinning and filter', () => {
  it('filters by field label', () => {
    const api = makeApi(makeProps(), { searchQuery: ref('license') })
    expect(api.unpinnedFieldKeys.value).toEqual(['licenceTypeId'])
  })

  it('splits pinned keys out of the unpinned list and their section', () => {
    const api = makeApi(makeProps(), { isPinned: (k) => k === 'productId' })
    expect(api.pinnedFieldKeys.value).toEqual(['productId'])
    expect(api.unpinnedFieldKeysBySection.value.key).toEqual(['licenceTypeId'])
  })

  it('"empty" keeps only unset fields and "filled" only set ones', () => {
    const props = makeProps({ resource: { id: 1, productId: 4 } })
    const empty = makeApi(props, { fieldFilter: ref('empty') })
    expect(empty.isVisible('productId')).toBe(false)
    expect(empty.isVisible('licenceTypeId')).toBe(true)
    expect(makeApi(props, { fieldFilter: ref('filled') }).isVisible('productId')).toBe(true)
  })
})
