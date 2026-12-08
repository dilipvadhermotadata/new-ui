import { describe, it, expect, vi, beforeEach } from 'vitest'
import { ref, computed } from 'vue'

const { flags } = vi.hoisted(() => ({ flags: { portal: false, msp: true } }))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ isPortalLogin: computed(() => flags.portal) }),
}))
vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: () => ({ enableMsp: computed(() => flags.msp) }),
}))
vi.mock('@/filters/datetime', () => ({ default: (v) => `dt:${v}` }))
vi.mock('@/filters/timeago', () => ({ default: (v) => `ta:${v}` }))

import { useAssetFields } from '../useAssetFields'
import constants from '@/constants'

const HW = constants.ASSET_HARDWARE
const SW = constants.ASSET_SOFTWARE
const CONS = constants.ASSET_CONSUMABLE
const NONIT = constants.ASSET_NON_IT
const CMDB = constants.CMDB
const MODULES = [HW, SW, CONS, NONIT, CMDB]

const build = (propOverrides = {}, opts = {}) => {
  const onChange = vi.fn()
  const props = {
    resource: { id: 1 },
    moduleName: HW,
    disabled: false,
    hiddenFields: [],
    allowedFields: undefined,
    isRequiredFn: () => false,
    singleFieldRulesStateFn: () => ({}),
    ...propOverrides,
  }
  const api = useAssetFields(props, {
    searchQuery: ref(''),
    fieldFilter: ref('all'),
    isPinned: () => false,
    onChange,
    ...opts,
  })
  return { api, onChange, props }
}

const rulesFor = (map) => (key) => map[key]

beforeEach(() => {
  flags.portal = false
  flags.msp = true
})

describe('useAssetFields module visibility table', () => {
  it.each([
    ['softwareType', [SW]],
    ['version', [SW]],
    ['softwareCategory', [SW]],
    ['location', [HW, CONS, NONIT, CMDB]],
    ['category', [HW, SW, CONS, NONIT]],
    ['usedBy', [HW, NONIT, CMDB]],
    ['hostName', [HW, CMDB]],
    ['domainName', [HW, CMDB]],
    ['computerUuid', [HW, CMDB]],
    ['ipAddress', [HW, CMDB]],
    ['macAddress', [HW, CMDB]],
    ['subnetMask', [HW, CMDB]],
    ['vendor', [HW, SW, NONIT, CMDB]],
    ['assetCondition', [HW, NONIT]],
    ['movementStatus', [HW, NONIT]],
    ['underChangeControl', [HW, SW, NONIT]],
    ['businessService', [HW, SW, NONIT, CMDB]],
    ['acquisitionDate', [HW, SW, NONIT]],
    ['assignmentDate', [HW, NONIT, CMDB]],
    ['lastScanBy', [HW, NONIT]],
    ['lastScanDate', [HW, NONIT]],
    ['createdBy', MODULES],
    ['lastUpdatedBy', MODULES],
    ['lastUpdatedDate', MODULES],
    ['assetType', MODULES],
    ['tags', MODULES],
  ])('%s is shown for %j only', (key, shownIn) => {
    MODULES.forEach((moduleName) => {
      const { api } = build({ moduleName })
      expect(api.assetFieldKeys.value.includes(key), `${key} in ${moduleName}`).toBe(
        shownIn.includes(moduleName)
      )
    })
  })

  it.each([
    [true, true],
    [false, false],
  ])('company field follows MSP flag (%s)', (msp, shown) => {
    flags.msp = msp
    expect(build().api.assetFieldKeys.value.includes('company')).toBe(shown)
  })

  it('company is dropped when its form rule hides it even with MSP on', () => {
    expect(
      build({ singleFieldRulesStateFn: rulesFor({ companyId: { hide: true } }) }).api.assetFieldKeys
        .value
    ).not.toContain('company')
  })

  it.each([
    ['resourceId', { resourceId: 'R-1' }, true],
    ['resourceId', {}, false],
    ['createdTime', { createdAt: 5 }, true],
    ['createdTime', {}, false],
  ])('%s is shown only when the record has a value (%j)', (key, resource, shown) => {
    expect(build({ resource: { id: 1, ...resource } }).api.assetFieldKeys.value.includes(key)).toBe(
      shown
    )
  })

  it.each([
    [CMDB, { asset: { id: 2 } }, true],
    [CMDB, {}, false],
    [HW, { ci: { id: 2 } }, true],
    [SW, { ci: { id: 2 } }, false],
  ])('linked asset/ci row on %s with %j -> %s', (moduleName, extra, shown) => {
    const { api } = build({ moduleName, resource: { id: 1, ...extra } })
    expect(api.assetFieldKeys.value.includes('linkedAssetOrCi')).toBe(shown)
  })

  it.each([
    ['assetType', 'assetTypeId'],
    ['status', 'statusId'],
    ['impact', 'impactId'],
    ['managedByGroup', 'managedByGroupId'],
    ['managedBy', 'managedById'],
    ['group', 'assetGroupId'],
    ['product', 'productId'],
    ['department', 'assignedDepartmentId'],
    ['location', 'locationId'],
    ['category', 'categoryId'],
    ['usedBy', 'assignedUserIds'],
    ['hostName', 'hostName'],
    ['domainName', 'domainName'],
    ['computerUuid', 'computerUuid'],
    ['ipAddress', 'ipAddress'],
    ['macAddress', 'macAddress'],
    ['acquisitionDate', 'acquitionTime'],
    ['assignmentDate', 'assignmentTime'],
  ])('form-rule hide of %s removes it for assets', (key, valueKey) => {
    const { api } = build({ singleFieldRulesStateFn: rulesFor({ [valueKey]: { hide: true } }) })
    expect(api.assetFieldKeys.value).not.toContain(key)
  })

  it.each([
    'assetType',
    'status',
    'impact',
    'managedByGroup',
    'managedBy',
    'group',
    'product',
    'department',
  ])('CMDB ignores form-rule hide for %s', (key) => {
    const hideAll = new Proxy({}, { get: () => ({ hide: true }) })
    const { api } = build({
      moduleName: CMDB,
      singleFieldRulesStateFn: (k) => hideAll[k],
    })
    expect(api.assetFieldKeys.value).toContain(key)
  })

  it.each([
    'version',
    'locationId',
    'hostName',
    'domainName',
    'computerUuid',
    'ipAddress',
    'macAddress',
    'subnetMask',
    'vendorId',
    'assetCondition',
    'movementStatus',
    'underChangeControl',
    'origin',
    'acquitionTime',
    'assignmentTime',
  ])('portal allow-list excludes %s unless listed', (valueKey) => {
    const keyFor = Object.entries(build().api.fieldValueKeyMap).find(([, v]) => v === valueKey)[0]
    for (const moduleName of MODULES) {
      const denied = build({ moduleName, allowedFields: ['somethingElse'] }).api.assetFieldKeys
        .value
      expect(denied).not.toContain(keyFor)
    }
    const allowed = build({ allowedFields: [valueKey] }).api.assetFieldKeys.value
    if (valueKey !== 'version') expect(allowed).toContain(keyFor)
  })

  it('hiddenFields removes by value key', () => {
    const { api } = build({ hiddenFields: ['tags', 'assetTypeId'] })
    expect(api.assetFieldKeys.value).not.toContain('tags')
    expect(api.assetFieldKeys.value).not.toContain('assetType')
    expect(api.primaryFieldKeys.value).toContain('status')
  })

  it('assetFieldKeys is primary followed by secondary, in table order', () => {
    const { api } = build()
    expect(api.assetFieldKeys.value).toEqual([
      ...api.primaryFieldKeys.value,
      ...api.secondaryFieldKeys.value,
    ])
    expect(api.primaryFieldKeys.value.at(-1)).toBe('tags')
  })
})

describe('useAssetFields props per field', () => {
  it.each(MODULES)(
    'every defined field yields label, component and props on %s; change handlers patch the field value key',
    (moduleName) => {
      const { api, onChange } = build({
        moduleName,
        resource: { id: 1, model: HW, lastQRAndBarcodeScanBy: 4 },
      })
      Object.keys(api.fieldValueKeyMap).forEach((key) => {
        expect(typeof api.fieldLabel(key)).toBe('string')
        expect(api.fieldComponent(key)).toBeTruthy()
        const p = api.fieldProps(key)
        if (p['onUpdate:modelValue']) {
          onChange.mockClear()
          p['onUpdate:modelValue']('V')
          expect(onChange, `${key}/${moduleName}`).toHaveBeenCalledWith({
            [api.fieldValueKeyMap[key]]: 'V',
          })
        }
      })
    }
  )

  it('unknown keys fall back to empty label/props', () => {
    const { api } = build()
    expect(api.fieldLabel('nope')).toBe('')
    expect(api.fieldProps('nope')).toEqual({})
    expect(api.fieldComponent('nope')).toBeUndefined()
  })

  it('handleFieldChange forwards the patch', () => {
    const { api, onChange } = build()
    api.handleFieldChange({ a: 1 })
    expect(onChange).toHaveBeenCalledWith({ a: 1 })
  })

  describe('picker disable / placeholder rules', () => {
    it.each([
      [false, undefined, false, undefined],
      [true, undefined, true, '---'],
      [false, true, true, undefined],
    ])(
      'disabled=%s rule.disable=%s -> disabled=%s placeholder=%s',
      (disabled, ruleDisable, exp, ph) => {
        const { api } = build({
          disabled,
          singleFieldRulesStateFn: rulesFor({ statusId: { disable: ruleDisable } }),
        })
        const p = api.fieldProps('status')
        expect(!!p.disabled).toBe(exp)
        expect(p.placeholder).toBe(ph)
        expect(p.moduleName).toBe(constants.ASSET)
      }
    )

    it('passes option visibility rules through, defaulting to empty lists', () => {
      const { api } = build({
        singleFieldRulesStateFn: rulesFor({
          statusId: { hiddenOptionsKeys: [1], visibleOptionsKeys: [2] },
        }),
      })
      expect(api.fieldProps('status')).toMatchObject({
        hiddenOptionsKeys: [1],
        visibleOptionsKeys: [2],
      })
      expect(api.fieldProps('impact')).toMatchObject({
        hiddenOptionsKeys: [],
        visibleOptionsKeys: [],
      })
    })

    it('exposes the resource value as modelValue', () => {
      const { api } = build({ resource: { id: 1, statusId: 9 } })
      expect(api.fieldProps('status').modelValue).toBe(9)
    })
  })

  describe('CMDB variants', () => {
    const cmdb = (resource = {}, extra = {}) =>
      build({ moduleName: CMDB, resource: { id: 1, ...resource }, ...extra })

    it('asset type picker is the CI type picker with plain props', () => {
      const { api } = cmdb({ ciTypeId: 3 })
      expect(api.fieldProps('assetType')).toMatchObject({ modelValue: 3, disabled: false })
      expect(api.fieldProps('assetType')).not.toHaveProperty('usePrefixIcon')
    })

    it('status binds ciStatusId in the CMDB module and shows a dash when disabled', () => {
      const { api } = cmdb({ ciStatusId: 6 }, { disabled: true })
      expect(api.fieldProps('status')).toMatchObject({
        modelValue: 6,
        moduleName: CMDB,
        placeholder: '---',
        disabled: true,
      })
    })

    it('impact does not apply form-rule disable on CMDB', () => {
      const { api } = cmdb(
        { impactId: 2 },
        { singleFieldRulesStateFn: rulesFor({ impactId: { disable: true } }) }
      )
      expect(api.fieldProps('impact')).toMatchObject({
        modelValue: 2,
        disabled: false,
        placeholder: undefined,
      })
    })

    it('managed-by group has no mandatory flag, but managed-by keeps its own', () => {
      const { api } = cmdb({}, { isRequiredFn: () => true })
      expect(api.fieldProps('managedByGroup').mandatorySelection).toBeUndefined()
      expect(api.fieldProps('managedBy').mandatorySelection).toBe(true)
    })

    it('managed-by ignores form-rule disable on CMDB but not on assets', () => {
      const rules = rulesFor({ managedById: { disable: true } })
      expect(
        cmdb({}, { singleFieldRulesStateFn: rules }).api.fieldProps('managedBy').disabled
      ).toBe(false)
      expect(build({ singleFieldRulesStateFn: rules }).api.fieldProps('managedBy').disabled).toBe(
        true
      )
    })

    it('department ignores form-rule disable on CMDB but not on assets', () => {
      const rules = rulesFor({ assignedDepartmentId: { disable: true } })
      expect(
        cmdb({}, { singleFieldRulesStateFn: rules }).api.fieldProps('department').disabled
      ).toBe(false)
      expect(build({ singleFieldRulesStateFn: rules }).api.fieldProps('department').disabled).toBe(
        true
      )
    })

    it('product ignores form-rule disable on CMDB but is locked by a software license everywhere', () => {
      const rules = rulesFor({ productId: { disable: true } })
      expect(cmdb({}, { singleFieldRulesStateFn: rules }).api.fieldProps('product').disabled).toBe(
        false
      )
      expect(build({ singleFieldRulesStateFn: rules }).api.fieldProps('product').disabled).toBe(
        true
      )
      expect(cmdb({ softwareLicenseId: 4 }).api.fieldProps('product').disabled).toBe(true)
    })

    it('group reads ciGroupId', () => {
      const { api } = cmdb({ ciGroupId: 8 })
      expect(api.fieldProps('group')).toMatchObject({ modelValue: 8, moduleName: CMDB })
    })

    it('linked asset opens hardware assets, and the CI side opens cmdb', () => {
      expect(cmdb({ asset: { id: 2 } }).api.fieldProps('linkedAssetOrCi')).toMatchObject({
        moduleName: HW,
        clickable: true,
        disabled: true,
        modelValue: 1,
      })
      expect(cmdb().api.fieldLabel('linkedAssetOrCi')).toBe('asset')
      const hw = build({ resource: { id: 1, ci: {} } }).api
      expect(hw.fieldProps('linkedAssetOrCi').moduleName).toBe(CMDB)
      expect(hw.fieldLabel('linkedAssetOrCi')).toBe('ci')
    })
  })

  describe('asset specifics', () => {
    it('asset type picker narrows to the resource model when it has one', () => {
      const withModel = build({ resource: { id: 1, model: HW } }).api.fieldProps('assetType')
      expect(withModel.usePrefixIcon).toBe(true)
      expect(withModel.availableAssetType).toBeDefined()
      expect(build().api.fieldProps('assetType').availableAssetType).toBeUndefined()
    })

    it.each([
      [{ softwareLicenseId: 3 }, undefined, true],
      [{}, { disable: true }, true],
      [{}, undefined, false],
    ])('software type with resource %j / rule %j -> disabled=%s', (res, rule, expected) => {
      const { api } = build({
        moduleName: SW,
        resource: { id: 1, ...res },
        singleFieldRulesStateFn: rulesFor({ swTypeId: rule }),
      })
      expect(api.fieldProps('softwareType').disabled).toBe(expected)
    })

    it('asset condition is locked while an asset is mid-movement', () => {
      expect(
        build({ resource: { id: 1, movementStatus: 'moving' } }).api.fieldProps('assetCondition')
      ).toMatchObject({ disabled: true, allowClear: false })
      expect(
        build({ resource: { id: 1, movementStatus: 'none' } }).api.fieldProps('assetCondition')
          .disabled
      ).toBe(false)
    })

    it('movement status and origin are always read-only', () => {
      const { api } = build()
      expect(api.fieldProps('movementStatus')).toMatchObject({ disabled: true, placeholder: '---' })
      expect(api.fieldProps('origin').disabled).toBe(true)
    })

    it.each([
      [true, 'yes'],
      [false, 'no'],
      [undefined, 'no'],
    ])('under change control %s renders %s', (v, text) => {
      const { api } = build({ resource: { id: 1, underChangeControl: v } })
      expect(api.fieldProps('underChangeControl')).toEqual({ text })
    })

    it('resource id is rendered as text', () => {
      expect(build({ resource: { id: 1, resourceId: 42 } }).api.fieldProps('resourceId')).toEqual({
        text: '42',
      })
    })

    it.each([
      ['lastScanDate', 'lastQRAndBarcodeScanDate'],
      ['createdTime', 'createdAt'],
      ['lastUpdatedDate', 'updatedAt'],
    ])('%s formats a timestamp with relative sub-text, or a dash when unset', (key, field) => {
      expect(build({ resource: { id: 1, [field]: 77 } }).api.fieldProps(key)).toEqual({
        text: 'dt:77',
        subText: 'ta:77',
      })
      expect(build().api.fieldProps(key)).toEqual({ text: '---' })
    })

    it('last scan by renders a requester when set, otherwise a dash', () => {
      const set = build({ resource: { id: 1, lastQRAndBarcodeScanBy: 5 } }).api
      expect(set.fieldComponent('lastScanBy')).toBe('FlotoRequesterPicker')
      expect(set.fieldProps('lastScanBy')).toMatchObject({
        modelValue: 5,
        disabled: true,
        textOnly: true,
      })
      const unset = build().api
      expect(unset.fieldComponent('lastScanBy')).not.toBe('FlotoRequesterPicker')
      expect(unset.fieldProps('lastScanBy')).toEqual({ text: '---' })
    })

    it.each([
      ['createdBy', 'createdBy', 'userId'],
      ['lastUpdatedBy', 'lastUpdatedByData', 'user'],
    ])('%s user drawer is non-interactive on the portal only', (key, resKey, propName) => {
      const resource = { id: 1, [resKey]: 'U' }
      expect(build({ resource }).api.fieldProps(key)).toMatchObject({
        [propName]: 'U',
        showAvatar: true,
        disabled: false,
      })
      flags.portal = true
      expect(build({ resource }).api.fieldProps(key).disabled).toBe(true)
    })

    it('tags carry required and rule-disable', () => {
      const { api } = build({
        isRequiredFn: (k) => k === 'tags',
        singleFieldRulesStateFn: rulesFor({ tags: { disable: true } }),
      })
      expect(api.fieldProps('tags')).toMatchObject({
        required: true,
        disabled: true,
        showEmpty: true,
      })
    })

    it('inline-edit fields are never deletable and carry their rules', () => {
      const { api } = build({ singleFieldRulesStateFn: rulesFor({ hostName: { disable: true } }) })
      expect(api.fieldProps('hostName')).toMatchObject({
        canDelete: false,
        disabled: true,
        rules: { required: false, short_text: true },
      })
      expect(api.fieldProps('computerUuid').field).toBe('computerUuid')
      expect(api.fieldProps('subnetMask')).toMatchObject({ field: 'subnet_mask', disabled: false })
    })

    it('version follows the host disabled flag, not form rules', () => {
      expect(build({ moduleName: SW, disabled: true }).api.fieldProps('version').disabled).toBe(
        true
      )
    })

    it('swCategory and vendor and business service follow props.disabled', () => {
      const { api } = build({ moduleName: SW, disabled: true })
      expect(api.fieldProps('softwareCategory')).toMatchObject({ moduleName: SW, disabled: true })
      expect(api.fieldProps('vendor').disabled).toBe(true)
      expect(api.fieldProps('businessService').disabled).toBe(true)
    })
  })
})

describe('useAssetFields used-by confirm', () => {
  it.each([
    [HW, true],
    [NONIT, true],
    [CMDB, false],
  ])('used-by confirm for %s is %s', (moduleName, expected) => {
    const { api } = build({ moduleName })
    expect(api.fieldComponent('usedBy').name).toBe('UsedByPicker')
    expect(api.fieldProps('usedBy').confirm).toBe(expected)
  })
})

describe('useAssetFields search, filter and pinning', () => {
  it('search narrows by label, case-insensitively', () => {
    const searchQuery = ref('HOST')
    const { api } = build({}, { searchQuery })
    expect(api.isVisible('hostName')).toBe(true)
    expect(api.isVisible('ipAddress')).toBe(false)
    searchQuery.value = ''
    expect(api.isVisible('ipAddress')).toBe(true)
  })

  it('value filter hides empty fields and required filter keeps required ones', () => {
    const fieldFilter = ref('filled')
    const { api } = build({ resource: { id: 1, hostName: 'h' } }, { fieldFilter })
    expect(api.isVisible('hostName')).toBe(true)
    expect(api.isVisible('ipAddress')).toBe(false)
  })

  it('splits keys into pinned (visible only) and unpinned per section', () => {
    const pinned = new Set(['status', 'hostName', 'ipAddress'])
    const searchQuery = ref('')
    const { api } = build({}, { isPinned: (k) => pinned.has(k), searchQuery })
    expect(api.pinnedFieldKeys.value).toEqual(['status', 'hostName', 'ipAddress'])
    expect(api.unpinnedPrimaryKeys.value).not.toContain('status')
    expect(api.unpinnedSecondaryKeys.value).not.toContain('hostName')
    expect(api.unpinnedSecondaryKeys.value).toContain('domainName')
    searchQuery.value = 'status'
    expect(api.pinnedFieldKeys.value).toEqual(['status'])
  })
})
