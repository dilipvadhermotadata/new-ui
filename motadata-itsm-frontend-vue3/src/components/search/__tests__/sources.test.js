import { describe, it, expect, vi } from 'vitest'

vi.mock('lodash/sortBy', () => ({ default: vi.fn((arr) => arr) }))
// Use Proxy so any Constants.XXX returns lowercase version of the key
vi.mock('@constants', () => ({
  default: new Proxy(
    {},
    {
      get: (target, prop) => {
        if (typeof prop === 'string') return prop.toLowerCase()
        return undefined
      },
    }
  ),
}))
vi.mock('@utils/auth', () => ({
  isPortalLogin: vi.fn(() => false),
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (k) => k,
  getRootPluaralTranslator: () => (k) => k,
  getModuleTranslator: () => (k) => k,
}))
vi.mock('@utils/id', () => ({ generateId: () => 'test-id' }))
vi.mock('@modules/project/helpers/status', () => ({
  default: vi.fn(() => []),
}))
vi.mock('@components/data-picker/support-level-options', () => ({
  SupportLevelOptions: vi.fn(() => []),
}))
vi.mock('@components/data-picker/approval-status-options', () => ({
  ApprovalStatusOptions: vi.fn(() => []),
  CheckerApprovalStatusOptions: vi.fn(() => []),
}))
vi.mock('@utils/status', () => ({
  KnowledgeStatusOptions: vi.fn(() => [
    { text: 'draft', key: 'draft' },
    { text: 'published', key: 'published' },
    { text: 'expired', key: 'expired' },
  ]),
}))
vi.mock('@data/escalation-level', () => ({
  EscalationLevelOptions: vi.fn(() => []),
}))
vi.mock('../../../data/response-escalation-level', () => ({
  ResponseEscalationLevelOptions: vi.fn(() => []),
}))
const mockBuildInputTypeForField = vi.fn(() => 'text')
const mockBuildValueTypeForField = vi.fn(() => 'string')
const mockBuildOperatorsForField = vi.fn(() => [])
const mockGetAdditionalFieldProps = vi.fn(() => ({}))
// Marker payload — lets tests assert which operator map a source was given without
// duplicating the real operator lists here. `tag` is spelled out because a source picks one
// operator out of it — and deliberately in the opposite order to data/form.js, so a source
// reading it by position would pick the wrong operator here.
const TAG_OPERATORS = [
  { name: 'all_members_exist', value: 'all_members_exist', key: 'all_members_exist' },
  {
    name: 'any_member_or_all_members_exist',
    value: 'any_member_or_all_members_exist',
    key: 'any_member_or_all_members_exist',
  },
]
const operatorMapsProxy = new Proxy(
  { tag: TAG_OPERATORS },
  { get: (target, key) => (key in target ? target[key] : [{ key: `${key}-set` }]) }
)
vi.mock('@data/form', () => ({
  flattenFields: vi.fn((fields) => fields || []),
  getOperatorMaps: vi.fn(() => operatorMapsProxy),
  buildInputTypeForField: (...args) => mockBuildInputTypeForField(...args),
  buildValueTypeForField: (...args) => mockBuildValueTypeForField(...args),
  buildOperatorsForField: (...args) => mockBuildOperatorsForField(...args),
  getAdditionalFieldProps: (...args) => mockGetAdditionalFieldProps(...args),
  // Marker payload — lets tests assert which set a source was given without
  // duplicating the real operator list here.
  buildDateOperators: (allowTime) => [{ key: allowTime ? 'datetime-set' : 'date-set' }],
}))
vi.mock('@data/operator', () => ({
  unaryOperators: ['is_empty', 'is_not_empty'],
}))
// Create a helper that returns empty options when called as a function
const makeDropdownFn = () => ({ options: [] })
const MIN_QUANTITY_TYPE_OPTIONS = [
  { text: 'unit', key: 'unit' },
  { text: 'percentage', key: 'percentage' },
]
vi.mock('@/data/qualification', () => ({
  dropdownTypeMap: new Proxy(
    { minQuantityType: () => ({ options: MIN_QUANTITY_TYPE_OPTIONS }) },
    {
      get(target, key) {
        return key in target ? target[key] : makeDropdownFn
      },
    }
  ),
}))
vi.mock('@modules/computer/helpers/options-map', () => ({
  osPlatformOptions: vi.fn(() => []),
}))

import {
  customSystemFileMappingMap,
  announcementListExcludeSearchParams,
  computerExcludeSearchParams,
  endpointcomputerExcludeSearchParams,
  discoveryAgentExcludeSearchParams,
  mobileAgentExcludeSearchParams,
  discoveryPollerConfigExcludeSearchParams,
  myTeamExcludeSearchParams,
  assetMovementAssetSelectionFixedSearchParams,
  endpointAgentIdSearchParams,
  endpointGroupSearchParams,
  getSearchSources,
  transformCustomFieldForSearch,
} from '../sources'

describe('search sources', () => {
  // ========================================================================
  // Static exports
  // ========================================================================
  describe('customSystemFileMappingMap', () => {
    it('exports customSystemFileMappingMap object', () => {
      expect(customSystemFileMappingMap).toBeDefined()
      expect(typeof customSystemFileMappingMap).toBe('object')
    })

    it('has expected keys', () => {
      expect(customSystemFileMappingMap.technician_group).toBeDefined()
      expect(customSystemFileMappingMap.requester_group).toBeDefined()
      expect(customSystemFileMappingMap.user_group).toBeDefined()
      expect(customSystemFileMappingMap.department).toBeDefined()
      expect(customSystemFileMappingMap.location).toBeDefined()
      expect(customSystemFileMappingMap.category).toBeDefined()
      expect(customSystemFileMappingMap.requester).toBeDefined()
      expect(customSystemFileMappingMap.technician).toBeDefined()
    })

    it('technician_group has correct structure', () => {
      const tg = customSystemFileMappingMap.technician_group
      expect(tg.vuexOptionKey).toBe('technicianGroupsOptions')
      expect(tg.inputType).toBe('dropdown')
      expect(tg.valueType).toBe('long')
    })

    it('requester_group has correct structure', () => {
      const rg = customSystemFileMappingMap.requester_group
      expect(rg.vuexOptionKey).toBe('requesterGroupsOptions')
      expect(rg.inputType).toBe('dropdown')
      expect(rg.valueType).toBe('long')
    })

    it('department has paramType variable', () => {
      expect(customSystemFileMappingMap.department.paramType).toBe('variable')
      expect(customSystemFileMappingMap.department.inputType).toBe('department')
    })

    it('location has paramType variable', () => {
      expect(customSystemFileMappingMap.location.paramType).toBe('variable')
      expect(customSystemFileMappingMap.location.inputType).toBe('location')
    })

    it('category has template vuexOptionKey', () => {
      expect(customSystemFileMappingMap.category.vuexOptionKey).toBe('{moduleName}Categories')
    })

    it('requester has requester inputType', () => {
      expect(customSystemFileMappingMap.requester.inputType).toBe('requester')
    })

    it('technician has dropdown inputType', () => {
      expect(customSystemFileMappingMap.technician.inputType).toBe('dropdown')
    })
  })

  // ========================================================================
  // Exclude search params arrays
  // ========================================================================
  describe('exclude search params', () => {
    it('announcementListExcludeSearchParams is array with expected entries', () => {
      expect(Array.isArray(announcementListExcludeSearchParams)).toBe(true)
      expect(announcementListExcludeSearchParams).toContain('cportalPermission')
      expect(announcementListExcludeSearchParams).toContain('announcement_status')
      expect(announcementListExcludeSearchParams).toContain('endTime')
    })

    it('computerExcludeSearchParams is array', () => {
      expect(Array.isArray(computerExcludeSearchParams)).toBe(true)
      expect(computerExcludeSearchParams).toContain('os_platform')
      expect(computerExcludeSearchParams).toContain('lastRefreshCallTime')
    })

    it('endpointcomputerExcludeSearchParams includes healthType', () => {
      expect(endpointcomputerExcludeSearchParams).toContain('healthType')
    })

    it('endpointcomputerExcludeSearchParams allows the Last Sync Date filter on Endpoint Scope', () => {
      expect(endpointcomputerExcludeSearchParams).not.toContain('lastRefreshCallTime')
    })

    it('discoveryAgentExcludeSearchParams includes healthType and tags', () => {
      expect(discoveryAgentExcludeSearchParams).toContain('healthType')
      expect(discoveryAgentExcludeSearchParams).toContain('tags')
    })

    it('mobileAgentExcludeSearchParams has many entries', () => {
      expect(mobileAgentExcludeSearchParams.length).toBeGreaterThan(5)
      expect(mobileAgentExcludeSearchParams).toContain('architecture')
    })

    it('discoveryPollerConfigExcludeSearchParams includes healthType', () => {
      expect(discoveryPollerConfigExcludeSearchParams).toContain('healthType')
    })

    it('myTeamExcludeSearchParams has many entries', () => {
      expect(myTeamExcludeSearchParams.length).toBeGreaterThan(10)
      expect(myTeamExcludeSearchParams).toContain('userLogOnName')
      expect(myTeamExcludeSearchParams).toContain('roles')
    })
  })

  // ========================================================================
  // assetMovementAssetSelectionFixedSearchParams
  // ========================================================================
  describe('endpointAgentIdSearchParams', () => {
    it('returns a single agentName db param scoped to the agent module', () => {
      const [param] = endpointAgentIdSearchParams()
      expect(param).toMatchObject({
        paramName: 'agentName',
        paramType: 'db',
        inputType: 'multiStringValue',
        allowedModules: ['agent'],
      })
    })

    it('is not part of the default agent search sources', () => {
      const agentSources = getSearchSources('agent', [], [])
      expect(agentSources.find((s) => s.paramName === 'agentName')).toBeUndefined()
    })
  })

  describe('endpointGroupSearchParams', () => {
    it('filters through the COMPUTER_GROUP server variable with in / not_in', () => {
      const [param] = endpointGroupSearchParams()
      expect(param).toMatchObject({
        paramName: 'computer_group',
        paramType: 'variable',
        inputType: 'computer_group',
        valueType: 'long',
        allowedModules: ['agent'],
      })
      expect(param.operators).toEqual([{ key: 'list-set' }])
    })
  })

  describe('assetMovementAssetSelectionFixedSearchParams', () => {
    it('is a function that returns an array', () => {
      expect(typeof assetMovementAssetSelectionFixedSearchParams).toBe('function')
      const result = assetMovementAssetSelectionFixedSearchParams()
      expect(Array.isArray(result)).toBe(true)
    })

    it('returns 3 search params', () => {
      const result = assetMovementAssetSelectionFixedSearchParams()
      expect(result).toHaveLength(3)
    })

    // This helper is not reachable through getSearchSources, so its date params need
    // their own allowTime guard.
    it('enables time on its date params', () => {
      const dateParams = assetMovementAssetSelectionFixedSearchParams().filter((p) =>
        ['createdTime', 'dueBy', 'createdDate'].includes(p.inputType)
      )
      expect(dateParams).toHaveLength(2)
      dateParams.forEach((p) => {
        expect(p.allowTime).toBe(true)
        expect(p.operators).toEqual([{ key: 'datetime-set' }])
      })
    })

    it('does not set allowTime on non-date params', () => {
      const source = assetMovementAssetSelectionFixedSearchParams().find(
        (p) => p.paramName === 'asset_movement_reference_number'
      )
      expect(source.allowTime).toBeUndefined()
    })

    it('each param has key, name, paramName, inputType, valueType', () => {
      const result = assetMovementAssetSelectionFixedSearchParams()
      result.forEach((param) => {
        expect(param).toHaveProperty('key')
        expect(param).toHaveProperty('name')
        expect(param).toHaveProperty('paramName')
        expect(param).toHaveProperty('inputType')
        expect(param).toHaveProperty('valueType')
        expect(param).toHaveProperty('exclusive', true)
        expect(param).toHaveProperty('operators')
        expect(param).toHaveProperty('supportedIn')
      })
    })

    it('contains asset_movement_date param', () => {
      const result = assetMovementAssetSelectionFixedSearchParams()
      const dateParam = result.find((p) => p.paramName === 'asset_movement_date')
      expect(dateParam).toBeDefined()
      expect(dateParam.inputType).toBe('createdTime')
      expect(dateParam.valueType).toBe('long')
    })

    it('contains asset_movement_reference_number param', () => {
      const result = assetMovementAssetSelectionFixedSearchParams()
      const refParam = result.find((p) => p.paramName === 'asset_movement_reference_number')
      expect(refParam).toBeDefined()
      expect(refParam.inputType).toBe('string')
      expect(refParam.valueType).toBe('string')
    })

    it('contains asset_movement_expected_return_date param', () => {
      const result = assetMovementAssetSelectionFixedSearchParams()
      const returnParam = result.find((p) => p.paramName === 'asset_movement_expected_return_date')
      expect(returnParam).toBeDefined()
      expect(returnParam.inputType).toBe('createdTime')
    })
  })

  // ========================================================================
  // getSearchSources
  // ========================================================================
  describe('getSearchSources', () => {
    it('is a function', () => {
      expect(typeof getSearchSources).toBe('function')
    })

    it('returns an array', () => {
      const result = getSearchSources('request', [], [])
      expect(Array.isArray(result)).toBe(true)
    })

    // TFS-45440: software license reuses the generic location/department/vendor/company filters.
    it.each(['locationId', 'departmentId', 'vendorId', 'companyId'])(
      'offers the %s filter in the software license module',
      (paramName) => {
        const source = getSearchSources('software_license', [], []).find(
          (s) => s.paramName === paramName
        )
        expect(source).toBeDefined()
        expect(source.allowedModules).toContain('software_license')
      }
    )

    // NR-45483: one unified access scope replaced the per-module ticket/asset custom scopes.
    // `inputType` has to be a string _base-value-input.vue still branches on, or the filter
    // renders no value picker at all.
    describe('access scope filter', () => {
      const accessScopeSource = (moduleName) =>
        getSearchSources(moduleName, [], []).find((s) => s.paramName === 'accessScopes')

      it('offers one access scope filter on the technician module', () => {
        const source = accessScopeSource('technician')
        expect(source).toBeDefined()
        expect(source.inputType).toBe('access_scopes')
        expect(source.valueType).toBe('long')
      })
    })

    // TFS-45428: closedBy lives on every ticket module, resolvedBy only on the two with a
    // Resolved status, firstResponseBy on request alone - and request keeps the requester
    // picker while the other modules use the technician one.
    describe('achiever filters', () => {
      const sourceFor = (moduleName, paramName) =>
        getSearchSources(moduleName, [], []).find((s) => s.paramName === paramName)

      it.each(['request', 'problem', 'change', 'release'])(
        'offers the Closed By filter in the %s module',
        (moduleName) => {
          expect(sourceFor(moduleName, 'closedBy')).toBeDefined()
        }
      )

      it.each(['request', 'problem'])(
        'offers the Resolved By filter in the %s module',
        (moduleName) => {
          expect(sourceFor(moduleName, 'resolvedBy')).toBeDefined()
        }
      )

      it.each(['change', 'release'])(
        'does not offer the Resolved By filter in the %s module',
        (moduleName) => {
          expect(sourceFor(moduleName, 'resolvedBy')).toBeUndefined()
        }
      )

      it('offers the First Response By filter in the request module alone', () => {
        expect(sourceFor('request', 'firstResponseBy')).toBeDefined()
        expect(sourceFor('problem', 'firstResponseBy')).toBeUndefined()
        expect(sourceFor('change', 'firstResponseBy')).toBeUndefined()
        expect(sourceFor('release', 'firstResponseBy')).toBeUndefined()
      })

      it('picks a requester on a request and a technician everywhere else', () => {
        expect(sourceFor('request', 'closedBy').vuexOptionKey).toBe('requesterOptions')
        expect(sourceFor('request', 'resolvedBy').vuexOptionKey).toBe('requesterOptions')
        expect(sourceFor('problem', 'closedBy').vuexOptionKey).toBe('technicianOptions')
        expect(sourceFor('problem', 'resolvedBy').vuexOptionKey).toBe('technicianOptions')
        expect(sourceFor('change', 'closedBy').vuexOptionKey).toBe('technicianOptions')
        expect(sourceFor('release', 'closedBy').vuexOptionKey).toBe('technicianOptions')
        expect(sourceFor('request', 'firstResponseBy').vuexOptionKey).toBe('technicianOptions')
      })
    })

    // TFS-47529: agent-module lists share these sources, so the agent-management lists
    // opt out through their exclude arrays.
    describe('reboot required filter', () => {
      const rebootSourceFor = (moduleName) =>
        getSearchSources(moduleName, [], []).find((s) => s.paramName === 'rebootRequired')

      it.each(['agent', 'patch_computers', 'packages_computers', 'vuln_endpoint_scope'])(
        'offers Reboot Required as a boolean equal filter in the %s module',
        (moduleName) => {
          expect(rebootSourceFor(moduleName)).toMatchObject({
            name: 'reboot_required',
            inputType: 'dropdown',
            valueType: 'boolean',
            operators: [{ key: 'equal-set' }],
          })
        }
      )

      it('is excluded from the discovery and mobile agent lists', () => {
        expect(discoveryAgentExcludeSearchParams).toContain('rebootRequired')
        expect(mobileAgentExcludeSearchParams).toContain('rebootRequired')
      })
    })

    // TFS-47436: unlike the computed available_quantity variable, these are real
    // ConsumableAsset columns, so they qualify as plain properties (no paramType).
    describe('consumable quantity filters', () => {
      const sourceFor = (moduleName, paramName) =>
        getSearchSources(moduleName, [], []).find((s) => s.paramName === paramName)

      it.each(['totalQuantity', 'allocatedQuantity', 'minQuantity'])(
        'offers %s as a whole-number property filter on consumables',
        (paramName) => {
          const source = sourceFor('asset_consumable', paramName)
          expect(source).toMatchObject({
            inputType: 'number',
            valueType: 'long',
            allowDecimal: false,
            operators: [{ key: 'number-set' }],
            allowedModules: ['asset_consumable'],
          })
          expect(source.paramType).toBeUndefined()
        }
      )

      it('offers Minimum Quantity Type as a unit/percentage list filter', () => {
        expect(sourceFor('asset_consumable', 'minQuantityType')).toMatchObject({
          inputType: 'dropdown',
          valueType: 'enum',
          operators: [{ key: 'list-set' }],
          options: MIN_QUANTITY_TYPE_OPTIONS,
          allowedModules: ['asset_consumable'],
        })
      })

      it('does not offer the quantity filters outside consumables', () => {
        ;['totalQuantity', 'allocatedQuantity', 'minQuantity', 'minQuantityType'].forEach(
          (paramName) => expect(sourceFor('asset_hardware', paramName)).toBeUndefined()
        )
      })
    })

    // Built-in sources are hardcoded per field rather than normalized centrally, so the
    // guard that matters is that NO date source is ever added without allowTime.
    describe('date-time support on built-in sources', () => {
      const dateInputTypes = ['createdTime', 'dueBy', 'createdDate']

      // Sources are only reachable by asking for a module they allow, so walk allowedModules
      // to a fixpoint instead of hardcoding a module list that would go stale.
      const allModuleNames = () => {
        const seen = new Set(['request'])
        for (let size = 0; size !== seen.size; ) {
          size = seen.size
          ;[...seen].forEach((m) =>
            getSearchSources(m, [], []).forEach((s) =>
              (s.allowedModules || []).forEach((a) => seen.add(a))
            )
          )
        }
        return [...seen]
      }

      const allDateSources = () =>
        allModuleNames().flatMap((m) =>
          getSearchSources(m, [], [])
            .filter((s) => dateInputTypes.indexOf(s.inputType) >= 0)
            .map((s) => ({ ...s, moduleName: m }))
        )

      it('reaches every module and finds date sources across more than one of them', () => {
        expect(allModuleNames().length).toBeGreaterThan(10)
        expect(new Set(allDateSources().map((s) => s.moduleName)).size).toBeGreaterThan(1)
      })

      // Fields the product itself only ever captures as a calendar date (their form pickers
      // are `:show-time="false"`), so the filter must not offer a time either.
      const dateOnlyParamNames = [
        'NonITPropertyGroup.warrentyExpirationDate',
        'NonITPropertyGroup.warrantyStartDate',
        'NonITPropertyGroup.auditDate',
        'HardwarePropertyGroup.warrentyExpirationDate',
        'HardwarePropertyGroup.warrantyStartDate',
        'HardwarePropertyGroup.warrantySyncLastDate',
        'HardwarePropertyGroup.auditDate',
        'EoslPropertyGroup.releaseDate',
        'EoslPropertyGroup.endOfActiveSupportDate',
        'EoslPropertyGroup.endOfLifeDate',
        'EoslPropertyGroup.endOfExtendedSupportDate',
        'expiryDate',
        'requiredByTime',
        'orderedDate',
        'assignmentTime',
        'acquitionTime',
        'activationStartTime',
        'activationEndTime',
        'renewalDate',
      ]

      it('enables time on every built-in date-time source in every module', () => {
        const offenders = allDateSources()
          .filter((s) => dateOnlyParamNames.indexOf(s.paramName) < 0)
          .filter((s) => s.allowTime !== true)
          .map((s) => `${s.moduleName}.${s.paramName}`)
        expect(offenders).toEqual([])
      })

      it('gives every built-in date-time source the date-time operator set', () => {
        const offenders = allDateSources()
          .filter((s) => dateOnlyParamNames.indexOf(s.paramName) < 0)
          .filter((s) => JSON.stringify(s.operators) !== JSON.stringify([{ key: 'datetime-set' }]))
          .map((s) => `${s.moduleName}.${s.paramName}`)
        expect(offenders).toEqual([])
      })

      it('keeps date-only sources on the date operator set with no time picker', () => {
        const dateOnly = allDateSources().filter(
          (s) => dateOnlyParamNames.indexOf(s.paramName) >= 0
        )
        expect(new Set(dateOnly.map((s) => s.paramName)).size).toBe(dateOnlyParamNames.length)
        const offenders = dateOnly
          .filter(
            (s) =>
              s.allowTime !== undefined ||
              JSON.stringify(s.operators) !== JSON.stringify([{ key: 'date-set' }])
          )
          .map((s) => `${s.moduleName}.${s.paramName}`)
        expect(offenders).toEqual([])
      })

      it('does not touch non-date sources', () => {
        const source = getSearchSources('request', [], []).find((s) => s.paramName === 'subject')
        expect(source.allowTime).toBeUndefined()
      })
    })

    it('filters sources by moduleName', () => {
      const requestSources = getSearchSources('request', [], [])
      const problemSources = getSearchSources('problem', [], [])
      // Each should only contain sources for their module
      requestSources.forEach((s) => {
        if (s.allowedModules) {
          expect(s.allowedModules).toContain('request')
        }
      })
      problemSources.forEach((s) => {
        if (s.allowedModules) {
          expect(s.allowedModules).toContain('problem')
        }
      })
    })

    it('labels the Request-module requestType filter "request_type" (renamed from "type")', () => {
      const requestSources = getSearchSources('request', [], [])
      const requestTypeSource = requestSources.find((s) => s.paramName === 'requestType')
      expect(requestTypeSource).toBeDefined()
      expect(requestTypeSource.name).toBe('request_type')
      expect(requestTypeSource.inputType).toBe('dropdown')
      expect(requestTypeSource.valueType).toBe('enum')
      expect(requestTypeSource.showOnSupportPortal).toBe(true)
      expect(requestTypeSource.allowedModules).toContain('request')
    })

    it('returns different sources for different modules', () => {
      const requestSources = getSearchSources('request', [], [])
      const assetSources = getSearchSources('asset_hardware', [], [])
      // They should be different lengths or content since different modules have different params
      expect(requestSources.length).not.toBe(0)
      expect(assetSources.length).not.toBe(0)
    })

    it('returns sources with correct structure', () => {
      const sources = getSearchSources('request', [], [])
      sources.forEach((s) => {
        expect(s).toHaveProperty('key')
        expect(s).toHaveProperty('name')
        expect(s).toHaveProperty('paramName')
        expect(s).toHaveProperty('inputType')
        expect(s).toHaveProperty('valueType')
      })
    })

    it('exposes Last Signed Date filter for request/change/contract/purchase, not problem/release', () => {
      const has = (mod) =>
        getSearchSources(mod, [], []).some(
          (s) => s.paramName === 'lastDigitalSignatureApprovedDate'
        )
      expect(has('request')).toBe(true)
      expect(has('change')).toBe(true)
      expect(has('contract')).toBe(true)
      expect(has('purchase')).toBe(true)
      expect(has('problem')).toBe(false)
      expect(has('release')).toBe(false)
    })

    it('exposes Digital Signature Status filter for request/change/contract/purchase, not problem/release', () => {
      const find = (mod) =>
        getSearchSources(mod, [], []).find((s) => s.paramName === 'digitalSignatureApprovalStatus')
      expect(find('request')).toBeDefined()
      expect(find('change')).toBeDefined()
      expect(find('contract')).toBeDefined()
      expect(find('purchase')).toBeDefined()
      expect(find('problem')).toBeUndefined()
      expect(find('release')).toBeUndefined()
    })

    it('offers only In / Not In on Digital Signature Status, as a multi-select enum', () => {
      const source = getSearchSources('request', [], []).find(
        (s) => s.paramName === 'digitalSignatureApprovalStatus'
      )
      // `list` is the In / Not In map — see form.test.js for its contents.
      expect(source.operators).toEqual([{ key: 'list-set' }])
      expect(source.inputType).toBe('dropdown')
      expect(source.valueType).toBe('enum')
      // Support portal shows the column too, so its search bar must offer the filter.
      expect(source.showOnSupportPortal).toBe(true)
    })

    it('includes custom field sources when resourceFields provided', () => {
      const fields = [
        { id: 100, title: 'Custom Field', type: 'text', order: 1, isSystemField: false },
      ]
      const result = getSearchSources('request', fields, [])
      const customField = result.find((s) => s.paramName === '100')
      expect(customField).toBeDefined()
    })

    it('offers an attachment custom field as a search source', () => {
      // 'upload' used to sit in the excluded-type list, so attachment custom fields could not be
      // searched on even though the system attachment column could.
      const fields = [
        {
          id: 321,
          title: 'New Attachment request',
          type: 'upload',
          order: 1,
          isSystemField: false,
        },
      ]
      const result = getSearchSources('request', fields, [], true)
      expect(result.find((s) => s.paramName === '321')).toBeDefined()
    })

    it('returns only custom fields when onlyCustomFields is true', () => {
      const fields = [
        { id: 100, title: 'Custom Field', type: 'text', order: 1, isSystemField: false },
      ]
      const result = getSearchSources('request', fields, [], true)
      // All results should be custom fields (paramName is string of id)
      result.forEach((s) => {
        expect(s.paramName).toBe('100')
      })
    })

    it('excludes system fields from resource fields', () => {
      const fields = [
        { id: 100, title: 'System', type: 'text', order: 1, isSystemField: true },
        { id: 101, title: 'Custom', type: 'text', order: 2, isSystemField: false },
      ]
      const result = getSearchSources('request', fields, [], true)
      expect(result.find((s) => s.paramName === '100')).toBeUndefined()
      expect(result.find((s) => s.paramName === '101')).toBeDefined()
    })

    it('exposes the OS deployment image as an osImage picker source bound to imageId', () => {
      const result = getSearchSources('os_deployment', [], [])
      const image = result.find((s) => s.paramName === 'imageId')
      expect(image).toBeDefined()
      expect(image.inputType).toBe('osImage')
      expect(image.valueType).toBe('long')
      // vuexOptionKey lets the applied-filter pill resolve imageId -> image name
      expect(image.vuexOptionKey).toBe('osImageOptions')
      expect(image.allowedModules).toContain('os_deployment')
    })

    it('exposes resolved CVEs as a patch variable source for both patch lists', () => {
      const result = getSearchSources('patch', [], [])
      const resolvedCves = result.find((s) => s.paramName === 'resolved_cve_related_patch')
      expect(resolvedCves).toBeDefined()
      // the backend resolves this ftvariable to the patch ids of the matching agent-patch relations
      expect(resolvedCves.paramType).toBe('variable')
      expect(resolvedCves.inputType).toBe('tags')
      expect(resolvedCves.valueType).toBe('string')
      expect(resolvedCves.exclusive).toBe(true)
      // "resolves any of these CVEs" — not "resolves all of them"
      expect(resolvedCves.operators).toEqual([
        expect.objectContaining({ value: 'any_member_or_all_members_exist' }),
      ])
      // getSearchSources already filters on allowedModules, so asserting it contains 'patch' proves
      // nothing — the filter is only meaningful if other modules do NOT get the source
      expect(
        getSearchSources('request', [], []).find(
          (s) => s.paramName === 'resolved_cve_related_patch'
        )
      ).toBeUndefined()
    })

    it('excludes excluded field types (section, label, upload, etc)', () => {
      const fields = [
        { id: 100, title: 'Section', type: 'section', order: 1, isSystemField: false },
        { id: 101, title: 'Label', type: 'label', order: 2, isSystemField: false },
        { id: 102, title: 'Valid', type: 'text', order: 3, isSystemField: false },
      ]
      const result = getSearchSources('request', fields, [], true)
      expect(result.find((s) => s.paramName === '100')).toBeUndefined()
      expect(result.find((s) => s.paramName === '101')).toBeUndefined()
      expect(result.find((s) => s.paramName === '102')).toBeDefined()
    })

    it('handles empty resourceFields', () => {
      const result = getSearchSources('request', null, [])
      expect(Array.isArray(result)).toBe(true)
    })

    // TFS-39734 — Knowledge search bar exposes ID / Subject / Status filters
    it('exposes ID (name), Subject and Status (kbStatus) sources for the Knowledge module', () => {
      const sources = getSearchSources('knowledge', [], [])
      const idSource = sources.find((s) => s.paramName === 'name')
      const subjectSource = sources.find((s) => s.paramName === 'subject')
      const statusSource = sources.find((s) => s.paramName === 'kbStatus')

      expect(idSource).toBeDefined()
      expect(idSource.inputType).toBe('string')
      expect(idSource.allowedModules).toContain('knowledge')

      expect(subjectSource).toBeDefined()
      expect(subjectSource.inputType).toBe('string')
      expect(subjectSource.allowedModules).toEqual(['knowledge'])

      expect(statusSource).toBeDefined()
      expect(statusSource.inputType).toBe('dropdown')
      expect(statusSource.valueType).toBe('enum')
      // No paramType: buildLeftOperand must default to 'property' so this sends
      // PropertyOperandRest{key:'knowledge.kbStatus'} — the form the backend already
      // takes from knowledge-list.vue and the list.vue status filter. 'db' would drop
      // the module prefix and send DbOperandRest{key:'kbStatus'} instead.
      expect(statusSource.paramType).toBeUndefined()
      expect(statusSource.allowedModules).toEqual(['knowledge'])
      // search.vue filters portal sources on `showOnSupportPortal === true`, so Status must
      // not carry the flag — requesters have no business filtering KBs by draft/expired.
      // Subject stays portal-visible for contrast.
      expect(statusSource.showOnSupportPortal).not.toBe(true)
      expect(subjectSource.showOnSupportPortal).toBe(true)
      expect(Array.isArray(statusSource.options)).toBe(true)
      const statusKeys = statusSource.options.map((o) => o.key)
      expect(statusKeys).toContain('draft')
      expect(statusKeys).toContain('published')
    })

    it('does not leak Knowledge-specific subject/kbStatus sources into other modules', () => {
      const requestSources = getSearchSources('request', [], [])
      // Request already has its own subject source (contains operators),
      // but must not have kbStatus.
      expect(requestSources.find((s) => s.paramName === 'kbStatus')).toBeUndefined()
    })

    it('exposes an Action Type (agentActionType) dropdown source for the Agent Actions module', () => {
      const sources = getSearchSources('agent_actions', [], [])
      const actionType = sources.find((s) => s.paramName === 'agentActionType')

      expect(actionType).toBeDefined()
      expect(actionType.name).toBe('action_type')
      expect(actionType.inputType).toBe('dropdown')
      expect(actionType.valueType).toBe('enum')
      // 'db' left operand — same wire format the AGENT_TASK_HISTORY Type filter already sends
      expect(actionType.paramType).toBe('db')
      expect(actionType.allowedModules).toEqual(['agent_actions'])
    })

    it('searches Agent Actions History rows on the execution status the server stores', () => {
      const sources = getSearchSources('agent_actions_history', [], [])
      const status = sources.find((s) => s.name === 'status')

      expect(status).toBeDefined()
      // `state` is no longer written to a deployment row, so searching on it matched nothing.
      expect(status.paramName).toBe('executionStatus')
      expect(status.paramType).toBe('db')
      expect(status.valueType).toBe('enum')
      expect(status.allowedModules).toEqual(['agent_actions_history', 'agent_task_history'])
    })

    it('keeps the Type (agentActionType) source scoped to Agent Task History', () => {
      const taskHistorySources = getSearchSources('agent_task_history', [], [])
      const typeSource = taskHistorySources.find((s) => s.paramName === 'agentActionType')
      expect(typeSource).toBeDefined()
      expect(typeSource.name).toBe('type')
      expect(typeSource.allowedModules).toEqual(['agent_task_history'])
    })

    it('adds supportData operators when supportData matches', () => {
      const sources = getSearchSources(
        'request',
        [],
        [
          {
            value: 'request.subject',
            fieldDetailsOptions: [{ id: 1, name: 'opt1' }],
          },
        ]
      )
      const subject = sources.find((s) => s.paramName === 'subject')
      if (subject) {
        expect(subject.fieldDetailsOptions).toBeDefined()
      }
    })
  })

  // ========================================================================
  // transformCustomFieldForSearch
  // ========================================================================
  describe('transformCustomFieldForSearch', () => {
    it('is a function', () => {
      expect(typeof transformCustomFieldForSearch).toBe('function')
    })

    it('transforms basic field', () => {
      const field = {
        id: 42,
        title: 'My Field',
        type: 'text',
        showOnSupportPortal: true,
      }
      const result = transformCustomFieldForSearch(field)
      expect(result.key).toBe('test-id')
      expect(result.name).toBe('My Field')
      expect(result.paramName).toBe('42')
      expect(result.exclusive).toBe(true)
      expect(result.showOnSupportPortal).toBe(true)
      expect(result.customFieldType).toBe('text')
    })

    it('uses assetCiTypeName in name when present', () => {
      const field = {
        id: 1,
        title: 'Asset Field',
        assetCiTypeName: 'Server',
        type: 'text',
      }
      const result = transformCustomFieldForSearch(field)
      expect(result.name).toBe('Asset Field (Server)')
    })

    it('converts date inputType to createdDate', () => {
      mockBuildInputTypeForField.mockReturnValue('date')
      const field = { id: 1, title: 'Date Field', type: 'date' }
      const result = transformCustomFieldForSearch(field)
      expect(result.inputType).toBe('createdDate')
      mockBuildInputTypeForField.mockReturnValue('text')
    })

    it('filters unary operators for system_field resolution type', () => {
      mockBuildOperatorsForField.mockReturnValue([
        { key: 'equal' },
        { key: 'is_empty' },
        { key: 'is_not_empty' },
      ])
      const field = {
        id: 1,
        title: 'System Field',
        type: 'text',
        fieldResolutionType: 'system_field',
      }
      const result = transformCustomFieldForSearch(field)
      expect(result.operators).toEqual([{ key: 'equal' }])
      mockBuildOperatorsForField.mockReturnValue([])
    })

    it('merges customSystemFileMappingMap for system_field with matching fieldReferenceType', () => {
      const field = {
        id: 1,
        title: 'Department Field',
        type: 'text',
        fieldResolutionType: 'system_field',
        fieldReferenceType: 'department',
      }
      const result = transformCustomFieldForSearch(field)
      expect(result.vuexOptionKey).toBe('departmentOptions')
      expect(result.fieldReferenceType).toBe('department')
    })

    it('does not merge mapping for non-system_field', () => {
      const field = {
        id: 1,
        title: 'Custom Field',
        type: 'text',
        fieldResolutionType: 'custom',
        fieldReferenceType: 'department',
      }
      const result = transformCustomFieldForSearch(field)
      expect(result.vuexOptionKey).toBeUndefined()
    })

    it('does not merge mapping for unknown fieldReferenceType', () => {
      const field = {
        id: 1,
        title: 'Custom Field',
        type: 'text',
        fieldResolutionType: 'system_field',
        fieldReferenceType: 'unknown_type',
      }
      const result = transformCustomFieldForSearch(field)
      expect(result.fieldReferenceType).toBeUndefined()
    })
  })
})
