import { describe, it, expect, vi } from 'vitest'
import { ref } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/filters/datetime', () => ({
  default: (v, _f, useTime = true) => `${useTime ? 'dt' : 'd'}:${v}`,
}))
vi.mock('@/filters/timeago', () => ({ default: (v) => `ta:${v}` }))
vi.mock('@/utils/popup', () => ({ popupAtBody: () => document.body }))
vi.mock('@/modules/contracts/components/detail/parent-contract-value.vue', () => ({
  default: { name: 'ParentContractValue', template: '<div />' },
}))
vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({
    formatCurrency: (amount, currencyId, mode) => `${Number(amount).toFixed(2)}:${mode}`,
  }),
}))

const isPortalLogin = ref(false)
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin }),
}))

import { useContractFields } from '@/modules/contracts/composables/useContractFields'

function makeProps(overrides = {}) {
  return { resource: { id: 1 }, moduleName: 'contract', disabled: false, ...overrides }
}

function makeApi(props, opts = {}) {
  return useContractFields(props, {
    emit: vi.fn(),
    searchQuery: ref(''),
    isPinned: () => false,
    ...opts,
  })
}

// Anything that is not explicitly gated by `when` must be offered even on an
// empty resource — the panel shows '---' rather than hiding the row.
const ALWAYS_VISIBLE = [
  'status',
  'contractNumber',
  'activationStartTime',
  'activationEndTime',
  'maintainceCost',
  'contractTypeId',
  'vendorId',
  'tags',
  'technicianId',
  'departmentId',
  'parentId',
  'renewed',
  'updatedAt',
  'lastDigitalSignatureApprovedDate',
  'createdBy',
  'createdAt',
  'lastUpdatedBy',
]

describe('useContractFields — field table', () => {
  it('exposes every ungated field, in prototype order, with a label and a component', () => {
    const api = makeApi(makeProps())
    expect(api.unpinnedFieldKeys.value).toEqual(ALWAYS_VISIBLE)
    api.unpinnedFieldKeys.value.forEach((key) => {
      expect(api.fieldLabel(key), key).toBeTruthy()
      expect(api.fieldComponent(key), key).toBeTruthy()
    })
  })

  it('renders the status dot from the contract status enum with the legacy colours', () => {
    const api = makeApi(makeProps({ resource: { contractStatus: 'active' } }))
    expect(api.fieldProps('status')).toEqual({ text: 'active', color: 'var(--secondary-green)' })
    const cancelled = makeApi(makeProps({ resource: { contractStatus: 'cancelled' } }))
    expect(cancelled.fieldProps('status').color).toBe('var(--secondary-red)')
  })

  it('falls back to --- for a contract with no status', () => {
    expect(makeApi(makeProps()).fieldProps('status').text).toBe('---')
  })

  it('formats the cost with the currency code and treats zero as unset, as the legacy row did', () => {
    const api = makeApi(makeProps({ resource: { maintainceCost: 100, currencyId: 1 } }))
    expect(api.fieldProps('maintainceCost').text).toBe('100.00:code')
    const free = makeApi(makeProps({ resource: { maintainceCost: 0 } }))
    expect(free.fieldProps('maintainceCost').text).toBe('---')
  })

  it('renders the term as dates without time and the bookkeeping rows with time + timeago', () => {
    const api = makeApi(
      makeProps({ resource: { activationStartTime: 111, updatedAt: 222, createdAt: 333 } })
    )
    expect(api.fieldProps('activationStartTime').text).toBe('d:111')
    expect(api.fieldProps('activationEndTime').text).toBe('---')
    expect(api.fieldProps('updatedAt')).toEqual({ text: 'dt:222', subText: 'ta:222' })
    expect(api.fieldProps('createdAt')).toEqual({ text: 'dt:333', subText: 'ta:333' })
  })

  it('reads renewed as yes / no', () => {
    expect(makeApi(makeProps({ resource: { renewed: true } })).fieldProps('renewed').text).toBe(
      'yes'
    )
    expect(makeApi(makeProps()).fieldProps('renewed').text).toBe('no')
  })

  it('hides the signature row until that workflow has run', () => {
    expect(makeApi(makeProps()).unpinnedFieldKeys.value).not.toContain(
      'digitalSignatureApprovalStatus'
    )
    const api = makeApi(makeProps({ resource: { digitalSignatureApprovalStatus: 'pending' } }))
    expect(api.fieldProps('digitalSignatureApprovalStatus')).toEqual({
      text: 'pending',
      color: 'var(--secondary-orange)',
    })
  })

  it('hides the last-updated and last-signed dates on the portal, as the legacy sidebar did', () => {
    isPortalLogin.value = true
    const keys = makeApi(makeProps()).unpinnedFieldKeys.value
    expect(keys).not.toContain('updatedAt')
    expect(keys).not.toContain('lastDigitalSignatureApprovedDate')
    isPortalLogin.value = false
  })

  it('keeps the vendor row editable and formatted as "<code>: <name>"', () => {
    const emit = vi.fn()
    const api = makeApi(makeProps({ resource: { vendorId: 3 } }), { emit })
    const props = api.fieldProps('vendorId')
    const rendered = api.fieldComponent('vendorId').call(null, props)
    expect(rendered.props.disabled).toBe(false)
    expect(rendered.children.trigger({ currentItem: { name: 'VCAT-3', text: 'Dell' } })).toBe(
      'VCAT-3: Dell'
    )
    props['onUpdate:modelValue'](5)
    expect(emit).toHaveBeenCalledWith('update:model-value', { vendorId: 5 })
  })

  it('hands the parent row the contract id and clears the parent with 0', () => {
    const emit = vi.fn()
    const api = makeApi(makeProps({ resource: { id: 7, parentId: 0 } }), { emit })
    const props = api.fieldProps('parentId')
    expect(props.contractId).toBe(7)
    expect(props.modelValue).toBeUndefined()
    props.onChange(undefined)
    expect(emit).toHaveBeenCalledWith('update:model-value', { parentId: 0 })
  })

  // The legacy sidebar opened the user drawer from both rows.
  it('keeps Created By and Last Updated By clickable for technicians only', () => {
    const api = makeApi(makeProps({ resource: { id: 1, createdBy: 4 } }))
    expect(api.fieldProps('createdBy').disabled).toBeUndefined()
    expect(api.fieldProps('lastUpdatedBy').disabled).toBe(false)
    isPortalLogin.value = true
    expect(makeApi(makeProps()).fieldProps('lastUpdatedBy').disabled).toBe(true)
    isPortalLogin.value = false
  })
})

describe('useContractFields — editability', () => {
  it('emits a patch for each editable field', () => {
    const emit = vi.fn()
    const api = makeApi(makeProps(), { emit })
    api.fieldProps('contractTypeId')['onUpdate:modelValue'](2)
    api.fieldProps('tags')['onUpdate:modelValue'](['a'])
    api.fieldProps('technicianId')['onUpdate:modelValue'](9)
    api.fieldProps('departmentId')['onUpdate:modelValue'](4)
    expect(emit.mock.calls.map((c) => c[1])).toEqual([
      { contractTypeId: 2 },
      { tags: ['a'] },
      { technicianId: 9 },
      { departmentId: 4 },
    ])
  })

  it('disables every editable field on a cancelled contract', () => {
    const api = makeApi(makeProps({ disabled: true }))
    ;['contractTypeId', 'vendorId', 'tags', 'technicianId', 'departmentId', 'parentId'].forEach(
      (key) => {
        expect(api.fieldProps(key).disabled, key).toBe(true)
      }
    )
  })
})

describe('useContractFields — search, pinning, sections and filter', () => {
  it('filters by field label', () => {
    const api = makeApi(makeProps(), { searchQuery: ref('contract_') })
    expect(api.unpinnedFieldKeys.value).toEqual([
      'contractNumber',
      'activationStartTime',
      'activationEndTime',
      'contractTypeId',
    ])
  })

  it('splits pinned keys out of the unpinned list and their section', () => {
    const api = makeApi(makeProps(), { isPinned: (k) => k === 'contractNumber' })
    expect(api.pinnedFieldKeys.value).toEqual(['contractNumber'])
    expect(api.unpinnedFieldKeys.value).not.toContain('contractNumber')
    expect(api.unpinnedFieldKeysBySection.value.key).not.toContain('contractNumber')
  })

  it('groups every visible unpinned field into key / more / system, none lost', () => {
    const api = makeApi(makeProps())
    const sections = api.unpinnedFieldKeysBySection.value
    expect(sections.key[0]).toBe('status')
    expect(sections.more[0]).toBe('technicianId')
    expect(sections.system).toContain('createdBy')
    const all = [...sections.key, ...sections.more, ...sections.system]
    expect(all.sort()).toEqual([...api.unpinnedFieldKeys.value].sort())
  })

  it('"empty" keeps only unset fields and "filled" only set ones, reading the record', () => {
    const props = makeProps({
      resource: {
        id: 1,
        contractNumber: 'C-9',
        contractStatus: 'active',
        tags: [],
        renewed: false,
      },
    })
    const empty = makeApi(props, { fieldFilter: ref('empty') })
    expect(empty.isVisible('contractNumber')).toBe(false)
    expect(empty.isVisible('status')).toBe(false)
    expect(empty.isVisible('tags')).toBe(true)
    // `false` is a chosen value on a boolean field, not an unset one.
    expect(empty.isVisible('renewed')).toBe(false)
    const filled = makeApi(props, { fieldFilter: ref('filled') })
    expect(filled.isVisible('contractNumber')).toBe(true)
    expect(filled.isVisible('tags')).toBe(false)
    expect(filled.isVisible('renewed')).toBe(true)
  })
})
