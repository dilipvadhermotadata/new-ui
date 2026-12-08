/**
 * Test type: Composable (unit)
 * Covers: admin/use-admin-modules.js
 *   - categories filters by isCategoryVisible / isItemVisible
 *   - frequentlyUsed returns only items with frequentlyUsed: true
 *   - whatsNew returns only items carrying a badge
 *   - filterCategories('') returns all visible categories
 *   - filterCategories('term') returns matching categories/items
 *   - groupedNav groups categories by moduleGroups() and drops empty groups
 *   - childCtx hasModule / hasPermission predicates
 *   - isItemVisible two-pass license/permission gates
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'

// ── Hoisted mock state ────────────────────────────────────────────────────────
const mockAvailableModules = vi.hoisted(() => ({ value: ['request', 'asset'] }))
const mockAiEnabled = vi.hoisted(() => ({ value: false }))
const mockMspEnabled = vi.hoisted(() => ({ value: false }))
const mockHasProjectRequesterLicense = vi.hoisted(() => ({ value: false }))
const mockIsSaasApplication = vi.hoisted(() => ({ value: false }))
const mockLicenseValue = vi.hoisted(() => ({ value: null }))
const mockMyAllowedModules = vi.hoisted(() => ({ value: [] }))
const mockEnabledGdprCompliance = vi.hoisted(() => ({ value: false }))
const mockTenantPrefrences = vi.hoisted(() => ({ value: null }))
const mockMultiTenantEnabled = vi.hoisted(() => ({ value: false }))
const mockEnableMsp = vi.hoisted(() => ({ value: false }))

// Controlled category/item fixtures returned by the mocked admin-module-map
const mockModuleList = vi.hoisted(() => vi.fn())
const mockModuleGroups = vi.hoisted(() => vi.fn())

// ── Module mocks ──────────────────────────────────────────────────────────────
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({
    availableModules: mockAvailableModules,
    hasProjectRequesterLicense: mockHasProjectRequesterLicense,
    aiEnabled: mockAiEnabled,
    mspEnabled: mockMspEnabled,
    isSaasApplication: mockIsSaasApplication,
    license: mockLicenseValue,
  }),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({
    myAllowedModules: mockMyAllowedModules,
    enabledGdprCompliance: mockEnabledGdprCompliance,
    tenantPrefrences: mockTenantPrefrences,
  }),
}))

vi.mock('@/state/organization/helpers', () => ({
  useOrganizationComputed: () => ({
    multiTenantEnabled: mockMultiTenantEnabled,
  }),
}))

vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: () => ({
    enableMsp: mockEnableMsp,
  }),
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    ASSET: 'asset',
    AI_TEXT_INTELLIGENCE: 'ai_text_intelligence',
    AI_STUDIO: 'ai_studio',
  },
}))

vi.mock('@utils/arr', () => ({
  searchList: vi.fn((list, term, fields) => {
    if (!term) return list
    return list.filter((item) =>
      fields.some((f) => {
        const v = item[f]
        return typeof v === 'string' && v.toLowerCase().includes(term.toLowerCase())
      })
    )
  }),
}))

vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: () => (key) => key,
  getRootPluaralTranslator: () => (key) => key,
  getModuleTranslator: () => (key) => key,
  getModulePluaralTranslator: () => (key) => key,
}))

vi.mock('@/modules/asset-management/api/asset-configuration-api', () => ({
  getAssetConfigurationSupportedDataApi: vi.fn().mockResolvedValue([]),
}))

vi.mock('../admin-module-map', () => ({
  moduleList: (...args) => mockModuleList(...args),
  moduleGroups: (...args) => mockModuleGroups(...args),
}))

import { useAdminModules } from '../use-admin-modules'

// ── Fixtures ──────────────────────────────────────────────────────────────────

const makeCategory = (overrides = {}) => ({
  key: 'cat-a',
  heading: 'Category A',
  items: [{ key: 'item-1', title: 'Item One', description: 'desc one' }],
  ...overrides,
})

const makeGroup = (categoryKeys) => ({
  key: 'g1',
  label: 'Group 1',
  categories: categoryKeys,
})

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('use-admin-modules.js', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockAvailableModules.value = ['request', 'asset']
    mockMyAllowedModules.value = []
    mockAiEnabled.value = false
    mockMspEnabled.value = false
    mockHasProjectRequesterLicense.value = false
    mockMultiTenantEnabled.value = false
    mockEnableMsp.value = false
    mockIsSaasApplication.value = false
    mockLicenseValue.value = null
    mockEnabledGdprCompliance.value = false
    mockTenantPrefrences.value = null
    mockModuleGroups.mockReturnValue([])
  })

  // ── categories ──────────────────────────────────────────────────────────────

  it('categories includes categories with visible items', () => {
    const cat = makeCategory()
    mockModuleList.mockReturnValue([cat])
    const { categories } = useAdminModules()
    expect(categories.value).toHaveLength(1)
    expect(categories.value[0].key).toBe('cat-a')
  })

  it('categories excludes a hideForSaas category on a SaaS server', () => {
    mockIsSaasApplication.value = true
    mockModuleList.mockReturnValue([makeCategory({ hideForSaas: true })])
    const { categories } = useAdminModules()
    expect(categories.value).toHaveLength(0)
  })

  it('categories keeps a hideForSaas category on an on-prem server', () => {
    mockIsSaasApplication.value = false
    mockModuleList.mockReturnValue([makeCategory({ hideForSaas: true })])
    const { categories } = useAdminModules()
    expect(categories.value.map((c) => c.key)).toEqual(['cat-a'])
  })

  it('hideForSaas wins over an isModuleAvailable that would otherwise pass', () => {
    mockIsSaasApplication.value = true
    mockModuleList.mockReturnValue([
      makeCategory({ hideForSaas: true, isModuleAvailable: () => true }),
    ])
    const { categories } = useAdminModules()
    expect(categories.value).toHaveLength(0)
  })

  it('categories keeps a category without hideForSaas on a SaaS server', () => {
    mockIsSaasApplication.value = true
    mockModuleList.mockReturnValue([makeCategory()])
    const { categories } = useAdminModules()
    expect(categories.value.map((c) => c.key)).toEqual(['cat-a'])
  })

  it('categories excludes items where isModuleAvailable returns false', () => {
    const cat = makeCategory({
      items: [
        { key: 'visible', title: 'Visible', isModuleAvailable: () => true },
        { key: 'hidden', title: 'Hidden', isModuleAvailable: () => false },
      ],
    })
    mockModuleList.mockReturnValue([cat])
    const { categories } = useAdminModules()
    const items = categories.value[0]?.items || []
    expect(items.map((i) => i.key)).toEqual(['visible'])
  })

  it('categories excludes items where isModuleEnabledForUser returns false', () => {
    mockMyAllowedModules.value = ['admin.allowed']
    const cat = makeCategory({
      items: [
        {
          key: 'ok',
          title: 'OK',
          isModuleEnabledForUser: (allowed) => allowed.includes('admin.allowed'),
        },
        { key: 'no', title: 'No', isModuleEnabledForUser: () => false },
      ],
    })
    mockModuleList.mockReturnValue([cat])
    const { categories } = useAdminModules()
    expect(categories.value[0].items.map((i) => i.key)).toEqual(['ok'])
  })

  it('categories drops entire category when all items are hidden', () => {
    const cat = makeCategory({
      items: [{ key: 'h', title: 'Hidden', isModuleAvailable: () => false }],
    })
    mockModuleList.mockReturnValue([cat])
    const { categories } = useAdminModules()
    expect(categories.value).toHaveLength(0)
  })

  it('categories hides a multiTenantEnabled category when multiTenant is false', () => {
    const cat = makeCategory({ multiTenantEnabled: true })
    mockModuleList.mockReturnValue([cat])
    const { categories } = useAdminModules()
    expect(categories.value).toHaveLength(0)
  })

  it('categories shows a multiTenantEnabled category when multiTenant is true', () => {
    mockMultiTenantEnabled.value = true
    const cat = makeCategory({ multiTenantEnabled: true })
    mockModuleList.mockReturnValue([cat])
    const { categories } = useAdminModules()
    expect(categories.value).toHaveLength(1)
  })

  it('categories shows a mspEnabled category when msp is enabled', () => {
    mockMspEnabled.value = true
    const cat = makeCategory({ mspEnabled: true })
    mockModuleList.mockReturnValue([cat])
    const { categories } = useAdminModules()
    expect(categories.value).toHaveLength(1)
  })

  // ── child titles ────────────────────────────────────────────────────────────

  it('resolves a child title declared as a fn of ctx', () => {
    const title = (ctx) => (ctx.hasModule('cmdb') ? 'asset / cmdb preference' : 'asset preference')
    mockModuleList.mockReturnValue([
      makeCategory({
        items: [
          { key: 'item-1', title: 'Item One', children: [{ key: 'asset-preference', title }] },
        ],
      }),
    ])

    mockAvailableModules.value = ['asset']
    expect(useAdminModules().categories.value[0].items[0].children[0].title).toBe(
      'asset preference'
    )

    mockAvailableModules.value = ['asset', 'cmdb']
    expect(useAdminModules().categories.value[0].items[0].children[0].title).toBe(
      'asset / cmdb preference'
    )
  })

  // ── frequentlyUsed ──────────────────────────────────────────────────────────

  it('frequentlyUsed returns only items flagged with frequentlyUsed: true', () => {
    const cat = makeCategory({
      items: [
        { key: 'freq', title: 'Freq', frequentlyUsed: true },
        { key: 'normal', title: 'Normal' },
      ],
    })
    mockModuleList.mockReturnValue([cat])
    const { frequentlyUsed } = useAdminModules()
    expect(frequentlyUsed.value.map((i) => i.key)).toEqual(['freq'])
  })

  it('frequentlyUsed is empty when no items are flagged', () => {
    const cat = makeCategory()
    mockModuleList.mockReturnValue([cat])
    const { frequentlyUsed } = useAdminModules()
    expect(frequentlyUsed.value).toHaveLength(0)
  })

  // ── whatsNew ────────────────────────────────────────────────────────────────

  it('whatsNew returns only items with a badge', () => {
    const cat = makeCategory({
      items: [
        { key: 'new', title: 'New Feature', badge: 'new' },
        { key: 'old', title: 'Old Feature' },
      ],
    })
    mockModuleList.mockReturnValue([cat])
    const { whatsNew } = useAdminModules()
    expect(whatsNew.value.map((i) => i.key)).toEqual(['new'])
  })

  // ── filterCategories ────────────────────────────────────────────────────────

  it('filterCategories with empty string returns all visible categories', () => {
    const cat = makeCategory()
    mockModuleList.mockReturnValue([cat])
    const { filterCategories } = useAdminModules()
    expect(filterCategories('')).toHaveLength(1)
  })

  it('filterCategories with null/undefined returns all visible categories', () => {
    const cat = makeCategory()
    mockModuleList.mockReturnValue([cat])
    const { filterCategories } = useAdminModules()
    expect(filterCategories(null)).toHaveLength(1)
    expect(filterCategories(undefined)).toHaveLength(1)
  })

  it('filterCategories with a matching term returns matching categories', () => {
    const cat = makeCategory({
      items: [
        { key: 'a', title: 'Authentication Settings', description: '' },
        { key: 'b', title: 'Email Templates', description: '' },
      ],
    })
    mockModuleList.mockReturnValue([cat])
    const { filterCategories } = useAdminModules()
    const result = filterCategories('auth')
    expect(result).toHaveLength(1)
    expect(result[0].items.map((i) => i.key)).toEqual(['a'])
  })

  it('filterCategories drops categories where no items match', () => {
    const cat = makeCategory({
      items: [{ key: 'x', title: 'Totally Different', description: '' }],
    })
    mockModuleList.mockReturnValue([cat])
    const { filterCategories } = useAdminModules()
    expect(filterCategories('authentication')).toHaveLength(0)
  })

  // ── groupedNav ──────────────────────────────────────────────────────────────

  it('groupedNav maps visible categories into their group', () => {
    const cat = makeCategory()
    mockModuleList.mockReturnValue([cat])
    mockModuleGroups.mockReturnValue([makeGroup(['cat-a'])])
    const { groupedNav } = useAdminModules()
    expect(groupedNav.value).toHaveLength(1)
    expect(groupedNav.value[0].categories).toHaveLength(1)
  })

  it('groupedNav drops groups where all categories are invisible', () => {
    mockModuleList.mockReturnValue([])
    mockModuleGroups.mockReturnValue([makeGroup(['cat-a'])])
    const { groupedNav } = useAdminModules()
    expect(groupedNav.value).toHaveLength(0)
  })
})
