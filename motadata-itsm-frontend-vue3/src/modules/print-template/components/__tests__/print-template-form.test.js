import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'

const { getServiceCatalogKeywordsApi, getPrintTemplateKeywordsApi, TransformKeyword } = vi.hoisted(
  () => ({
    getServiceCatalogKeywordsApi: vi.fn().mockResolvedValue({ keywords: [] }),
    getPrintTemplateKeywordsApi: vi.fn().mockResolvedValue({ keywords: [] }),
    TransformKeyword: vi.fn((d) => ({ ...d, group: d.groupName })),
  })
)

vi.mock('@/state/keyword/api', () => ({
  getServiceCatalogKeywordsApi,
  getPrintTemplateKeywordsApi,
  TransformKeyword,
}))

vi.mock('@/modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: {
    asset_hardware: 'Hardware',
    asset_software: 'Software',
    asset_non_it: 'NonIT',
    asset_consumable: 'Consumable',
  },
}))

const { fetchAssetTypes, fetchCiTypes } = vi.hoisted(() => ({
  fetchAssetTypes: vi.fn(),
  fetchCiTypes: vi.fn(),
}))

vi.mock('@/state/asset-type/helpers', () => ({
  useAssetTypeMethods: () => ({ fetchAssetTypes }),
}))

vi.mock('@/state/ci-type', () => ({
  useCiTypeMethods: () => ({ fetchCiTypes }),
}))

vi.mock('@/constants', () => ({
  default: {
    REQUEST: 'request',
    CMDB: 'cmdb',
    SERVICE_CATALOG: 'service_catalog',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    SEND_TO_REPAIR: 'send_to_repair',
    RETURN_FROM_REPAIR: 'return_from_repair',
    ASSET_TRANSFER: 'asset_transfer',
  },
}))

vi.mock('@/components/email-keywords/keyword-selector.vue', () => ({
  default: { name: 'KeywordSelector', template: '<div class="stub-KeywordSelector" />' },
}))

vi.mock('@/components/data-picker/asset-movement-type-picker.vue', () => ({
  default: { name: 'AssetMovementTypePicker', template: '<div />' },
}))

vi.mock('@/components/placeholder-configure/placeholder-configure-input.vue', () => ({
  default: { name: 'PlaceholderConfigureInput', template: '<div />' },
}))

import PrintTemplateForm from '../print-template-form.vue'

const mountForm = (overrides = {}) =>
  shallowMount(PrintTemplateForm, {
    props: {
      moduleName: overrides.moduleName || 'request',
      defaultValue: overrides.defaultValue || {},
      assetMovementModel: overrides.assetMovementModel || false,
      parentId: overrides.parentId,
    },
  })

describe('components/print-template-form.vue', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  it('renders without errors', () => {
    expect(mountForm().exists()).toBe(true)
  })

  describe('isAsset computed', () => {
    it('is true for asset_hardware', () => {
      expect(mountForm({ moduleName: 'asset_hardware' }).vm.$.setupState.isAsset).toBe(true)
    })

    it('is true for asset_software', () => {
      expect(mountForm({ moduleName: 'asset_software' }).vm.$.setupState.isAsset).toBe(true)
    })

    it('is true for asset_non_it', () => {
      expect(mountForm({ moduleName: 'asset_non_it' }).vm.$.setupState.isAsset).toBe(true)
    })

    it('is true for asset_consumable', () => {
      expect(mountForm({ moduleName: 'asset_consumable' }).vm.$.setupState.isAsset).toBe(true)
    })

    it('is false for request', () => {
      expect(mountForm({ moduleName: 'request' }).vm.$.setupState.isAsset).toBe(false)
    })

    it('is false for change', () => {
      expect(mountForm({ moduleName: 'change' }).vm.$.setupState.isAsset).toBe(false)
    })

    it('is false for service_catalog', () => {
      expect(mountForm({ moduleName: 'service_catalog' }).vm.$.setupState.isAsset).toBe(false)
    })
  })

  describe('fetchKeywords — normal module', () => {
    it('calls getPrintTemplateKeywordsApi with moduleName on mount', async () => {
      mountForm({ moduleName: 'request' })
      await flushPromises()
      expect(getPrintTemplateKeywordsApi).toHaveBeenCalledWith('request', undefined, null, {
        definedPropertyType: 'print_template_type',
      })
    })

    it('calls getPrintTemplateKeywordsApi with assetmovement/... path when assetMovementModel', async () => {
      mountForm({ moduleName: 'send_to_repair', assetMovementModel: true })
      await flushPromises()
      expect(getPrintTemplateKeywordsApi).toHaveBeenCalledWith(
        expect.stringContaining('assetmovement/'),
        undefined,
        null,
        expect.any(Object)
      )
    })

    it('clears loading after keywords resolve', async () => {
      const wrapper = mountForm({ moduleName: 'request' })
      await flushPromises()
      expect(wrapper.vm.$.setupState.loading).toBe(false)
    })
  })

  // CMDB scopes its templates by CI type, the way asset modules scope by asset type.
  describe('CMDB / CI type', () => {
    it('is cmdb only for the cmdb module', () => {
      expect(mountForm({ moduleName: 'cmdb' }).vm.$.setupState.isCmdb).toBe(true)
      expect(mountForm({ moduleName: 'request' }).vm.$.setupState.isCmdb).toBe(false)
      expect(mountForm({ moduleName: 'asset_hardware' }).vm.$.setupState.isCmdb).toBe(false)
    })

    it('is not treated as an asset module', () => {
      expect(mountForm({ moduleName: 'cmdb' }).vm.$.setupState.isAsset).toBe(false)
    })

    it('scopes keywords by ciTypeId rather than assetTypeId', async () => {
      mountForm({ moduleName: 'cmdb', defaultValue: { ciTypeId: 7 } })
      await flushPromises()
      expect(getPrintTemplateKeywordsApi).toHaveBeenCalledWith('cmdb', undefined, 7, {
        definedPropertyType: 'print_template_type',
      })
    })

    it('sends null for keywords until a CI type is chosen', async () => {
      mountForm({ moduleName: 'cmdb' })
      await flushPromises()
      expect(getPrintTemplateKeywordsApi).toHaveBeenCalledWith('cmdb', undefined, null, {
        definedPropertyType: 'print_template_type',
      })
    })

    // A stray assetTypeId on a CMDB template must not leak into the keyword path,
    // or the backend resolves fields for the wrong type.
    it('ignores assetTypeId on a CMDB template', async () => {
      mountForm({ moduleName: 'cmdb', defaultValue: { ciTypeId: 7, assetTypeId: 10 } })
      await flushPromises()
      expect(getPrintTemplateKeywordsApi).toHaveBeenCalledWith('cmdb', undefined, 7, {
        definedPropertyType: 'print_template_type',
      })
    })

    it('still scopes asset modules by assetTypeId', async () => {
      mountForm({ moduleName: 'asset_hardware', defaultValue: { assetTypeId: 10 } })
      await flushPromises()
      expect(getPrintTemplateKeywordsApi).toHaveBeenCalledWith('asset_hardware', undefined, 10, {
        definedPropertyType: 'print_template_type',
      })
    })

    // Backend returns no ciTypeId for saved CI templates; the mandatory picker then
    // fills Base CI, which must not wipe the saved format on edit.
    it('keeps saved content when an existing template gets its CI type defaulted', async () => {
      const wrapper = mountForm({
        moduleName: 'cmdb',
        defaultValue: { id: 74, content: '<p>{#ci.name#}</p>' },
      })
      await flushPromises()
      wrapper.vm.$.setupState.template.ciTypeId = 1
      await flushPromises()
      expect(wrapper.vm.$.setupState.template.content).toBe('<p>{#ci.name#}</p>')
    })

    it('clears content when the CI type changes on a new template', async () => {
      const wrapper = mountForm({ moduleName: 'cmdb', defaultValue: { content: '<p>x</p>' } })
      await flushPromises()
      wrapper.vm.$.setupState.template.content = '<p>typed</p>'
      wrapper.vm.$.setupState.template.ciTypeId = 3
      await flushPromises()
      expect(wrapper.vm.$.setupState.template.content).toBe('')
    })

    it('refetches keywords when the CI type changes', async () => {
      const wrapper = mountForm({ moduleName: 'cmdb', defaultValue: { ciTypeId: 7 } })
      await flushPromises()
      getPrintTemplateKeywordsApi.mockClear()

      await wrapper.setProps({ defaultValue: { ciTypeId: 8 } })
      await flushPromises()
      expect(getPrintTemplateKeywordsApi).toHaveBeenCalledWith(
        'cmdb',
        undefined,
        8,
        expect.any(Object)
      )
    })
  })

  // The type pickers render names from these stores, and the form is reachable by
  // direct URL, so it can't assume the list page already populated them.
  describe('type store loading', () => {
    it('loads CI types for the cmdb module', () => {
      mountForm({ moduleName: 'cmdb' })
      expect(fetchCiTypes).toHaveBeenCalled()
      expect(fetchAssetTypes).not.toHaveBeenCalled()
    })

    it('loads asset types for an asset module', () => {
      mountForm({ moduleName: 'asset_hardware' })
      expect(fetchAssetTypes).toHaveBeenCalled()
      expect(fetchCiTypes).not.toHaveBeenCalled()
    })

    it('loads asset types for an asset movement template', () => {
      mountForm({ moduleName: 'send_to_repair', assetMovementModel: true })
      expect(fetchAssetTypes).toHaveBeenCalled()
    })

    it('loads neither for a module with no type picker', () => {
      mountForm({ moduleName: 'request' })
      expect(fetchAssetTypes).not.toHaveBeenCalled()
      expect(fetchCiTypes).not.toHaveBeenCalled()
    })
  })

  describe('fetchKeywords — service_catalog module', () => {
    it('calls getServiceCatalogKeywordsApi when moduleName is service_catalog and parentId is set', async () => {
      mountForm({ moduleName: 'service_catalog', parentId: 42 })
      await flushPromises()
      expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(42, {
        definedPropertyType: 'print_template_type',
      })
    })

    it('falls back to getPrintTemplateKeywordsApi when parentId is absent for service_catalog', async () => {
      mountForm({ moduleName: 'service_catalog' })
      await flushPromises()
      expect(getPrintTemplateKeywordsApi).toHaveBeenCalled()
      expect(getServiceCatalogKeywordsApi).not.toHaveBeenCalled()
    })
  })

  describe('template reactive seeding', () => {
    it('seeds template from defaultValue prop', () => {
      const wrapper = mountForm({ defaultValue: { name: 'My Template', content: '<p>hi</p>' } })
      expect(wrapper.vm.$.setupState.template.name).toBe('My Template')
      expect(wrapper.vm.$.setupState.template.content).toBe('<p>hi</p>')
    })
  })

  describe('handleSubmit / emit save', () => {
    it('emits "save" with the current template value', async () => {
      const wrapper = mountForm({
        defaultValue: { name: 'T', content: '<p>x</p>' },
      })
      wrapper.vm.$.setupState.handleSubmit()
      expect(wrapper.emitted('save')).toBeTruthy()
      expect(wrapper.emitted('save')[0][0]).toMatchObject({ name: 'T' })
    })
  })

  describe('defineExpose — submit method', () => {
    it('exposes submit method', () => {
      const wrapper = mountForm()
      expect(typeof wrapper.vm.submit).toBe('function')
    })
  })

  describe('isRequest computed', () => {
    it('is true when moduleName is "request"', () => {
      expect(mountForm({ moduleName: 'request' }).vm.$.setupState.isRequest).toBe(true)
    })

    it('is false when moduleName is "change"', () => {
      expect(mountForm({ moduleName: 'change' }).vm.$.setupState.isRequest).toBe(false)
    })

    it('is false for asset modules', () => {
      expect(mountForm({ moduleName: 'asset_hardware' }).vm.$.setupState.isRequest).toBe(false)
    })

    it('is false for service_catalog', () => {
      expect(mountForm({ moduleName: 'service_catalog' }).vm.$.setupState.isRequest).toBe(false)
    })
  })

  describe('isServiceCatalog computed', () => {
    it('is true when moduleName is "service_catalog"', () => {
      expect(mountForm({ moduleName: 'service_catalog' }).vm.$.setupState.isServiceCatalog).toBe(
        true
      )
    })

    it('is false when moduleName is "request"', () => {
      expect(mountForm({ moduleName: 'request' }).vm.$.setupState.isServiceCatalog).toBe(false)
    })

    it('is false for asset modules', () => {
      expect(mountForm({ moduleName: 'asset_hardware' }).vm.$.setupState.isServiceCatalog).toBe(
        false
      )
    })
  })

  describe('visibility toggle gating by module', () => {
    it('renders the visibility field for service_catalog', () => {
      const wrapper = mountForm({ moduleName: 'service_catalog', parentId: 5 })
      expect(wrapper.find('#visibility').exists()).toBe(true)
    })

    it('renders the visibility field for request', () => {
      const wrapper = mountForm({ moduleName: 'request' })
      expect(wrapper.find('#visibility').exists()).toBe(true)
    })

    it('hides the visibility field for asset modules', () => {
      const wrapper = mountForm({ moduleName: 'asset_hardware' })
      expect(wrapper.find('#visibility').exists()).toBe(false)
    })

    it('includes visibility in save payload when moduleName is service_catalog', () => {
      const wrapper = mountForm({
        moduleName: 'service_catalog',
        parentId: 5,
        defaultValue: { visibility: 'support_portal' },
      })
      wrapper.vm.$.setupState.handleSubmit()
      const saved = wrapper.emitted('save')[0][0]
      expect(saved.visibility).toBe('support_portal')
    })
  })

  describe('portalOptions', () => {
    it('contains technician_portal and support_portal options', () => {
      const wrapper = mountForm({ moduleName: 'request' })
      const opts = wrapper.vm.$.setupState.portalOptions
      expect(opts.map((o) => o.value)).toContain('technician_portal')
      expect(opts.map((o) => o.value)).toContain('support_portal')
    })

    it('has exactly 2 options', () => {
      const wrapper = mountForm({ moduleName: 'request' })
      expect(wrapper.vm.$.setupState.portalOptions).toHaveLength(2)
    })
  })

  describe('visibility field', () => {
    it('seeds template.visibility from defaultValue', () => {
      const wrapper = mountForm({
        moduleName: 'request',
        defaultValue: { visibility: 'support_portal' },
      })
      expect(wrapper.vm.$.setupState.template.visibility).toBe('support_portal')
    })

    it('includes visibility in save payload when moduleName is request', () => {
      const wrapper = mountForm({
        moduleName: 'request',
        defaultValue: { visibility: 'technician_portal' },
      })
      wrapper.vm.$.setupState.handleSubmit()
      const saved = wrapper.emitted('save')[0][0]
      expect(saved.visibility).toBe('technician_portal')
    })
  })

  describe('fetchKeywords — service_catalog via Constants', () => {
    it('uses Constants.SERVICE_CATALOG comparison (not hardcoded string)', async () => {
      mountForm({ moduleName: 'service_catalog', parentId: 10 })
      await flushPromises()
      expect(getServiceCatalogKeywordsApi).toHaveBeenCalledWith(10, expect.any(Object))
    })
  })

  describe('availableAssetType computed', () => {
    it('returns "Hardware" for asset_hardware', () => {
      const wrapper = mountForm({ moduleName: 'asset_hardware' })
      expect(wrapper.vm.$.setupState.availableAssetType).toBe('Hardware')
    })

    it('returns undefined for request', () => {
      const wrapper = mountForm({ moduleName: 'request' })
      expect(wrapper.vm.$.setupState.availableAssetType).toBeUndefined()
    })
  })
})
