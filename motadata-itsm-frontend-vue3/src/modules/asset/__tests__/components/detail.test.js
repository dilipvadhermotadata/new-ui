import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'

const mockRouteQuery = vi.hoisted(() => ({ value: {} }))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({
    params: { assetType: 'asset_hardware', id: '1', ciType: undefined },
    query: mockRouteQuery.value,
    meta: {},
  }),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k, __t: (k) => k }),
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn().mockReturnValue('/asset/list'),
  }),
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: vi.fn(() => ({
    isPortalLogin: { value: false },
  })),
}))

vi.mock('@/state/license/helpers', async () => {
  const { ref } = await import('vue')
  return {
    useLicenseComputed: vi.fn(() => ({
      availableModules: ref(['asset', 'cmdb', 'vuln']),
    })),
  }
})

vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeComputed: vi.fn(() => ({
    assetTypes: { value: [] },
  })),
}))

vi.mock('@/state/ci-type/helpers', () => ({
  useCiTypeComputed: vi.fn(() => ({
    ciTypes: { value: [] },
  })),
}))

vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: vi.fn(() => ({
    tenantPrefrences: { value: { enableAutoUnistalltionSoftware: false } },
    myAllowedModules: { value: ['asset.can_view_geo_location'] },
  })),
}))

vi.mock('@/state/software-type/helpers', () => ({
  useSoftwareTypeComputed: vi.fn(() => ({
    softwareTypeOptions: { value: [] },
  })),
}))

vi.mock('@/state/custom-rules/helpers', () => ({
  useCustomRulesComputed: vi.fn(() => ({})),
}))

vi.mock('@/state/form/helpers', () => ({
  useFormMethods: vi.fn(() => ({
    fetchForm: vi.fn(),
  })),
}))

// Only feeds the CI property probe; the form store it reads is not set up here.
vi.mock('@/modules/asset/composables/useAssetCustomFields', () => ({
  useAssetCustomFields: () => ({ totalCustomFields: { value: [] } }),
}))

vi.mock('../../asset-api', () => ({
  getApi: vi.fn().mockResolvedValue({ id: 1, name: 'Asset-001', type: 'HardwareAssetRest' }),
  updateApi: vi.fn().mockResolvedValue({}),
  deleteAssetApi: vi.fn().mockResolvedValue({}),
  getUsedByOrLocationApi: vi.fn().mockResolvedValue({ items: [] }),
  getPropertyGroupApi: vi.fn().mockResolvedValue({ assetPropertyGroupList: [] }),
  varianceDetectionManuallyApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@modules/asset-management/api/asset-type-api', () => ({
  getAssetTypeConfigInfoApi: vi.fn().mockResolvedValue({ component: [] }),
}))

vi.mock('@modules/my-approval/my-approval-api', () => ({
  getApprovalResourceDetailApi: vi.fn().mockResolvedValue({ id: 1 }),
}))

vi.mock('@components/relation/relation-api', () => ({
  getRelationCountApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@data/recursive', () => ({
  findValuePathWithItems: vi.fn(() => []),
  findValueObject: vi.fn(() => undefined),
}))

vi.mock('../../helpers/asset-type', () => ({
  getAssetTypeSystemName: {
    computer: 'computer',
    server: 'Server',
    desktops: 'Desktop',
    laptops: 'Laptop',
  },
}))

vi.mock('@data/form-rules', () => ({
  executionTypeMap: { create_and_edit: 'create_and_edit', edit: 'edit', create: 'create' },
  eventTypeMap: { load: 'load', change: 'change', submit: 'submit' },
  formRulesSupportedModules: ['asset'],
}))

vi.mock('@utils/get-icon', () => ({
  getIcon: vi.fn((id) => id),
}))

vi.mock('@/constants', () => ({
  default: {
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CMDB: 'cmdb',
    CI: 'ci',
    EOSL_INSIGHT: 'eosl_insight',
    VULN: 'vuln',
  },
}))

// Mock all child components that would cause side effects
vi.mock('../../components/detail/detail.vue', () => ({
  default: {
    name: 'DetailView',
    template:
      '<div class="detail-view"><slot /><slot name="actions" /><slot name="before-title" /></div>',
  },
}))
vi.mock('../../components/action-menu.vue', () => ({
  default: { name: 'ActionMenu', template: '<div />' },
}))
vi.mock('../../components/barcode/barcode-renderer.vue', () => ({
  default: { name: 'BarcodeRenderer', template: '<div />' },
}))
vi.mock('../../components/asset-form-edit-modal.vue', () => ({
  default: { name: 'AssetFormEditModal', template: '<div />' },
}))
vi.mock('@/modules/vulnerability-endpoint-scope/components/vulnerabilities-tab.vue', () => ({
  default: { name: 'VulnerabilitiesTab', template: '<div />' },
}))

import AssetDetail from '../../components/detail.vue'

describe('AssetDetailView (components/detail.vue)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  const wrap = (overrides = {}) =>
    shallowMount(AssetDetail, {
      props: {
        moduleName: 'asset_hardware',
        resourceId: 1,
        disabled: false,
        useTransition: false,
        ...overrides,
      },
      global: { renderStubDefaultSlot: true },
    })

  it('renders without errors', async () => {
    const wrapper = wrap()
    await flushPromises()
    expect(wrapper.exists()).toBe(true)
  })

  it('starts with loading as true', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.loading).toBe(true)
  })

  it('loading becomes false after getTicket resolves', async () => {
    const wrapper = wrap()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.loading).toBe(false)
  })

  it('calls getApi with correct params on mount', async () => {
    const { getApi } = await import('../../asset-api')
    wrap()
    await flushPromises()
    expect(getApi).toHaveBeenCalledWith('asset_hardware', 1, { archived: true })
  })

  it('starts with activeTabKey as overview', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.activeTabKey).toBe('overview')
  })

  it('starts with asset as empty object', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.asset).toEqual({})
  })

  it('sets asset after successful API call', async () => {
    const wrapper = wrap()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.asset.id).toBe(1)
  })

  it('hasAssetModule is true when asset is in available modules', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.hasAssetModule).toBe(true)
  })

  it('isDisabled is false when not disabled and asset is loaded', async () => {
    const wrapper = wrap()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    // isDisabled = props.disabled || asset.archived; asset.archived is undefined → falsy
    expect(state.isDisabled).toBeFalsy()
  })

  it('isDisabled is true when disabled prop is true', () => {
    const wrapper = wrap({ disabled: true })
    const state = wrapper.vm.$.setupState
    expect(state.isDisabled).toBe(true)
  })

  it('singleFieldRulesStateFn returns empty object for any paramName', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    expect(state.singleFieldRulesStateFn('statusId')).toEqual({})
  })

  it('emits resource event with asset data', async () => {
    const wrapper = wrap()
    await flushPromises()
    expect(wrapper.emitted('resource')).toBeTruthy()
    expect(wrapper.emitted('resource')[0][0].id).toBe(1)
  })

  it('handles error from getApi gracefully', async () => {
    const { getApi } = await import('../../asset-api')
    getApi.mockRejectedValueOnce({ response: { status: 404 } })
    const wrapper = wrap()
    await flushPromises()
    const state = wrapper.vm.$.setupState
    expect(state.error).toBeTruthy()
  })

  it('getTabIcon returns the tab id as icon name', () => {
    const wrapper = wrap()
    const state = wrapper.vm.$.setupState
    const icon = state.getTabIcon('property')
    expect(icon).toBe('property')
  })

  // TFS-41672: Managed By update not reflecting until refresh.
  // The asset PATCH response serializer can omit managed-by fields, so the
  // merge must keep the user's edited value instead of clobbering it with the
  // undefined that transformAssetForList produces for the missing key.
  it('reflects an edited field instantly even when the update response omits it', async () => {
    const { updateApi } = await import('../../asset-api')
    updateApi.mockResolvedValueOnce({}) // PATCH response that drops managedByGroupId
    const wrapper = wrap()
    await flushPromises()
    const state = wrapper.vm.$.setupState

    await state.update({ managedByGroupId: 99 })
    await flushPromises()

    expect(state.asset.managedByGroupId).toBe(99)
  })

  it('keeps server-returned fields while still reflecting the edited value', async () => {
    const { updateApi } = await import('../../asset-api')
    updateApi.mockResolvedValueOnce({ checkerApprovalStatus: 'pending' })
    const wrapper = wrap()
    await flushPromises()
    const state = wrapper.vm.$.setupState

    await state.update({ managedByGroupId: 7 })
    await flushPromises()

    expect(state.asset.managedByGroupId).toBe(7)
    expect(state.asset.checkerApprovalStatus).toBe('pending')
  })
})

// TFS-47459: tab rebuilds must not reset a still-valid active tab on consumable assets
describe('AssetDetailView — consumable tab preservation (TFS-47459)', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    mockRouteQuery.value = {}
  })

  const wrapConsumable = () =>
    shallowMount(AssetDetail, {
      props: {
        moduleName: 'asset_consumable',
        resourceId: 1,
        disabled: false,
        useTransition: false,
      },
      global: { renderStubDefaultSlot: true },
    })

  it('keeps linked_events active across tab rebuilds', async () => {
    const wrapper = wrapConsumable()
    await flushPromises()
    const state = wrapper.vm.$.setupState

    state.activeTabKey = 'linked_events'
    await flushPromises()

    // a changed tab list (e.g. relation count in the tab name) forces a deep-unequal rebuild
    state.allowedTabs = state.allowedTabs.map((tab) =>
      tab.id === 'linked_events' ? { ...tab, name: `${tab.name} changed` } : tab
    )
    await flushPromises()

    expect(state.activeTabKey).toBe('linked_events')
  })
})
