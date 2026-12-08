import { describe, it, expect, vi } from 'vitest'
import { ref, computed } from 'vue'

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: computed(() => false) }),
}))
vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: () => ({ enableMsp: computed(() => true) }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `ta:${v}` }))

import { useAssetFields } from '@/modules/asset/composables/useAssetFields'
import constants from '@/constants'

function makeProps(overrides = {}) {
  return {
    resource: { id: 1 },
    moduleName: constants.ASSET_HARDWARE,
    disabled: false,
    hiddenFields: [],
    allowedFields: undefined,
    isRequiredFn: () => false,
    singleFieldRulesStateFn: () => ({}),
    ...overrides,
  }
}

function makeApi(props, opts = {}) {
  return useAssetFields(props, {
    searchQuery: ref(''),
    fieldFilter: ref('all'),
    isPinned: () => false,
    onChange: vi.fn(),
    ...opts,
  })
}

describe('useAssetFields — module gating', () => {
  it('uses the CI variants of asset type / status / group on CMDB', () => {
    const api = makeApi(makeProps({ moduleName: constants.CMDB }))
    expect(api.fieldComponent('assetType')).toBe('FlotoCITypePicker')
    expect(api.fieldLabel('assetType')).toBe('ci_type')
    expect(api.fieldValueKeyMap.status).toBe('ciStatusId')
    expect(api.fieldValueKeyMap.group).toBe('ciGroupId')
  })

  it('uses the asset variants on a hardware asset', () => {
    const api = makeApi(makeProps())
    expect(api.fieldComponent('assetType')).toBe('FlotoAssetTypePicker')
    expect(api.fieldValueKeyMap.status).toBe('statusId')
    expect(api.fieldValueKeyMap.group).toBe('assetGroupId')
  })

  it('shows software-only fields on software assets and hides hardware-only ones', () => {
    const api = makeApi(makeProps({ moduleName: constants.ASSET_SOFTWARE }))
    expect(api.assetFieldKeys.value).toContain('softwareType')
    expect(api.assetFieldKeys.value).toContain('version')
    expect(api.assetFieldKeys.value).toContain('softwareCategory')
    expect(api.assetFieldKeys.value).not.toContain('ipAddress')
    expect(api.assetFieldKeys.value).not.toContain('location')
    expect(api.assetFieldKeys.value).not.toContain('assignmentDate')
  })

  it('drops movement/condition/scan fields on consumables', () => {
    const api = makeApi(makeProps({ moduleName: constants.ASSET_CONSUMABLE }))
    for (const key of [
      'assetCondition',
      'movementStatus',
      'lastScanBy',
      'lastScanDate',
      'vendor',
    ]) {
      expect(api.assetFieldKeys.value).not.toContain(key)
    }
  })

  it('shows the linked CI only when the asset actually carries one', () => {
    expect(makeApi(makeProps()).assetFieldKeys.value).not.toContain('linkedAssetOrCi')
    const api = makeApi(makeProps({ resource: { id: 1, ci: { id: 9 } } }))
    expect(api.assetFieldKeys.value).toContain('linkedAssetOrCi')
  })
})

describe('useAssetFields — form rules, allow-list and hidden fields', () => {
  it('drops a field its form rule hides', () => {
    const api = makeApi(
      makeProps({ singleFieldRulesStateFn: (k) => (k === 'locationId' ? { hide: true } : {}) })
    )
    expect(api.assetFieldKeys.value).not.toContain('location')
  })

  it('disables a field its form rule disables', () => {
    const api = makeApi(
      makeProps({ singleFieldRulesStateFn: (k) => (k === 'ipAddress' ? { disable: true } : {}) })
    )
    expect(api.fieldProps('ipAddress').disabled).toBe(true)
  })

  it('honours the portal allow-list', () => {
    const api = makeApi(makeProps({ allowedFields: ['ipAddress'] }))
    expect(api.assetFieldKeys.value).toContain('ipAddress')
    expect(api.assetFieldKeys.value).not.toContain('macAddress')
  })

  it('drops fields listed in hiddenFields', () => {
    const api = makeApi(makeProps({ hiddenFields: ['tags'] }))
    expect(api.assetFieldKeys.value).not.toContain('tags')
  })
})

describe('useAssetFields — props and change routing', () => {
  it('routes an edit back through onChange under the field value key', () => {
    const onChange = vi.fn()
    const api = makeApi(makeProps(), { onChange })
    api.fieldProps('hostName')['onUpdate:modelValue']('web-01')
    expect(onChange).toHaveBeenCalledWith({ hostName: 'web-01' })
  })

  it('locks asset condition while the asset is in movement', () => {
    const inMovement = makeApi(makeProps({ resource: { id: 1, movementStatus: 'in_transit' } }))
    expect(inMovement.fieldProps('assetCondition').disabled).toBe(true)
    const settled = makeApi(makeProps({ resource: { id: 1, movementStatus: 'none' } }))
    expect(settled.fieldProps('assetCondition').disabled).toBe(false)
  })

  it('renders a dash instead of an empty requester picker when nothing was scanned', () => {
    const api = makeApi(makeProps())
    expect(api.fieldComponent('lastScanBy')).not.toBe('FlotoRequesterPicker')
    expect(api.fieldProps('lastScanBy').text).toBe('---')
  })

  it.each(['acquisitionDate', 'assignmentDate'])(
    'renders %s as a borderless full-width date-only picker',
    (key) => {
      const props = makeApi(makeProps()).fieldProps(key)
      expect(props.showTime).toBe(false)
      expect(props.inputClasses).toBe('material-input-no-border')
      expect(props.class).toBe('material-input-no-border w-full')
    }
  )

  it('pairs a timestamp with its relative time', () => {
    const api = makeApi(makeProps({ resource: { id: 1, updatedAt: 123 } }))
    expect(api.fieldProps('lastUpdatedDate')).toEqual({ text: 'dt:123', subText: 'ta:123' })
  })
})

describe('useAssetFields — search, filter and pinning', () => {
  it('filters by label text', () => {
    const searchQuery = ref('vendor')
    const api = makeApi(makeProps(), { searchQuery })
    expect(api.isVisible('vendor')).toBe(true)
    expect(api.isVisible('location')).toBe(false)
  })

  it('splits empty from filled by the field value key', () => {
    const fieldFilter = ref('empty')
    const api = makeApi(makeProps({ resource: { id: 1, hostName: 'web-01' } }), { fieldFilter })
    expect(api.isVisible('hostName')).toBe(false)
    expect(api.isVisible('ipAddress')).toBe(true)
    fieldFilter.value = 'filled'
    expect(api.isVisible('hostName')).toBe(true)
    expect(api.isVisible('ipAddress')).toBe(false)
  })

  it('moves pinned keys out of the unpinned lists', () => {
    const api = makeApi(makeProps(), { isPinned: (key) => key === 'status' })
    expect(api.pinnedFieldKeys.value).toEqual(['status'])
    expect(api.unpinnedPrimaryKeys.value).not.toContain('status')
  })
})
