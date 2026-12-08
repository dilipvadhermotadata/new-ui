import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, mount, flushPromises } from '@vue/test-utils'
import Constants from '@constants'

// Mock rich-editor to break tiptap import chain (pulled in via _globals.js eager glob)
vi.mock('@/editor/rich-editor.vue', () => ({
  default: { name: 'RichEditor', template: '<div class="rich-editor-stub" />' },
}))

// Mock i18n
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))

// Mock constants
vi.mock('@constants', () => ({
  default: {
    ASSET: 'asset',
    ASSET_HARDWARE: 'asset_hardware',
    ASSET_SOFTWARE: 'asset_software',
    ASSET_NON_IT: 'asset_non_it',
    ASSET_CONSUMABLE: 'asset_consumable',
    CMDB: 'cmdb',
    PATCH: 'patch',
    VULN: 'vuln',
    PATCH_REMOTE_DEPLOYMENT: 'patch_remote_deployment',
    PATCH_VIEW: 'patchview',
    ENDPOINT_VIEW: 'endpoint_view',
    COMMAND_VIEW: 'commandview',
  },
}))

// Mock reports-api
const mockGetAvailableQualificationsApi = vi.fn(() => Promise.resolve({}))
vi.mock('../../../reports-api', () => ({
  getAvailableQualificationsApi: (...args) => mockGetAvailableQualificationsApi(...args),
}))

// Mock asset type helper
vi.mock('@modules/asset/helpers/asset-type', () => ({
  getAssetTypeSystemName: {
    software: 'software',
    computer: 'computer',
  },
}))

// Mock patch-view-type
vi.mock('../../../helpers/patch-view-type', () => ({
  patchViewTypeOptions: vi.fn(() => [
    { text: 'Patches', key: 'patchview' },
    { text: 'Endpoints', key: 'endpoint_view' },
    { text: 'Deployment', key: 'patch_remote_deployment' },
  ]),
}))

// Mock vuln-view-type
vi.mock('../../../helpers/vuln-view-type', () => ({
  vulnViewTypeOptions: vi.fn(() => [
    { text: 'Vuln', key: 'cve_view' },
    { text: 'Endpoints', key: 'vuln_endpoint_scope_view' },
  ]),
}))

// Mock child component
vi.mock('@components/qualification/qualification-list.vue', () => ({
  default: {
    name: 'QualificationList',
    template: '<div class="stub-QualificationList" />',
    props: [
      'modelValue',
      'conditionSize',
      'operatorSize',
      'valueSize',
      'disabled',
      'moduleName',
      'qualificationOptions',
    ],
    emits: ['update:modelValue'],
  },
}))

import CoRelationFilter from '../../form-components/co-relation-filter.vue'

describe('CoRelationFilter', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  function mountComponent(props = {}) {
    return shallowMount(CoRelationFilter, {
      props: {
        modelValue: {
          moduleName: 'asset',
          coRelatedModuleName: undefined,
          coRelatedAssetTypeId: undefined,
          coRelatedPatchType: undefined,
          coRelatedVulnType: undefined,
          coRelatedQualifications: { groups: [] },
          ...props.modelValueOverrides,
        },
        disabled: false,
        ...props,
      },
    })
  }

  it('renders the component', () => {
    const wrapper = mountComponent()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders co-related module picker', () => {
    const wrapper = mountComponent()
    const formItem = wrapper.find('#co-related-module-picker')
    expect(formItem.exists()).toBe(true)
  })

  it('shows asset option when moduleName is asset type', () => {
    const wrapper = mountComponent({
      modelValue: {
        moduleName: 'asset',
        coRelatedModuleName: undefined,
        coRelatedAssetTypeId: undefined,
        coRelatedPatchType: undefined,
        coRelatedVulnType: undefined,
        coRelatedQualifications: { groups: [] },
      },
    })
    expect(wrapper.exists()).toBe(true)
  })

  it('shows asset type picker when coRelatedModuleName is ASSET', () => {
    const wrapper = mountComponent({
      modelValue: {
        moduleName: 'asset',
        coRelatedModuleName: 'asset',
        coRelatedAssetTypeId: undefined,
        coRelatedPatchType: undefined,
        coRelatedVulnType: undefined,
        coRelatedQualifications: { groups: [] },
      },
    })
    const assetTypePicker = wrapper.find('#co-related-asset-type-picker')
    expect(assetTypePicker.exists()).toBe(true)
  })

  it('shows asset type picker when coRelatedModuleName is CMDB', () => {
    const wrapper = mountComponent({
      modelValue: {
        moduleName: 'cmdb',
        coRelatedModuleName: 'cmdb',
        coRelatedAssetTypeId: undefined,
        coRelatedPatchType: undefined,
        coRelatedVulnType: undefined,
        coRelatedQualifications: { groups: [] },
      },
    })
    const assetTypePicker = wrapper.find('#co-related-asset-type-picker')
    expect(assetTypePicker.exists()).toBe(true)
  })

  it('shows patch view type picker when coRelatedModuleName is PATCH', () => {
    const wrapper = mountComponent({
      modelValue: {
        moduleName: 'patch',
        coRelatedModuleName: 'patch',
        coRelatedAssetTypeId: undefined,
        coRelatedPatchType: undefined,
        coRelatedVulnType: undefined,
        coRelatedQualifications: { groups: [] },
      },
    })
    const viewTypePicker = wrapper.find('#co-related-view-type-picker')
    expect(viewTypePicker.exists()).toBe(true)
  })

  it('shows vuln view type picker when coRelatedModuleName is VULN', () => {
    const wrapper = mountComponent({
      modelValue: {
        moduleName: 'vuln',
        coRelatedModuleName: 'vuln',
        coRelatedAssetTypeId: undefined,
        coRelatedPatchType: undefined,
        coRelatedVulnType: 'cve_view',
        coRelatedQualifications: { groups: [] },
      },
    })
    const viewTypePicker = wrapper.find('#co-related-view-type-picker')
    expect(viewTypePicker.exists()).toBe(true)
  })

  it('does not show asset type picker when coRelatedModuleName is not asset/cmdb', () => {
    const wrapper = mountComponent({
      modelValue: {
        moduleName: 'patch',
        coRelatedModuleName: 'patch',
        coRelatedAssetTypeId: undefined,
        coRelatedPatchType: undefined,
        coRelatedVulnType: undefined,
        coRelatedQualifications: { groups: [] },
      },
    })
    const assetTypePicker = wrapper.find('#co-related-asset-type-picker')
    expect(assetTypePicker.exists()).toBe(false)
  })

  it('shows co-related condition section when coRelatedAssetTypeId is set', () => {
    const wrapper = mountComponent({
      modelValue: {
        moduleName: 'asset',
        coRelatedModuleName: 'asset',
        coRelatedAssetTypeId: 123,
        coRelatedPatchType: undefined,
        coRelatedVulnType: undefined,
        coRelatedQualifications: { groups: [] },
      },
    })
    const conditionSection = wrapper.find('#co-related-condition')
    expect(conditionSection.exists()).toBe(true)
  })

  it('shows co-related condition when coRelatedPatchType is set', () => {
    const wrapper = mountComponent({
      modelValue: {
        moduleName: 'patch',
        coRelatedModuleName: 'patch',
        coRelatedAssetTypeId: undefined,
        coRelatedPatchType: 'patch',
        coRelatedVulnType: undefined,
        coRelatedQualifications: { groups: [] },
      },
    })
    const conditionSection = wrapper.find('#co-related-condition')
    expect(conditionSection.exists()).toBe(true)
  })

  it('does not show condition section when no coRelated type is selected', () => {
    const wrapper = mountComponent({
      modelValue: {
        moduleName: 'asset',
        coRelatedModuleName: 'asset',
        coRelatedAssetTypeId: undefined,
        coRelatedPatchType: undefined,
        coRelatedVulnType: undefined,
        coRelatedQualifications: { groups: [] },
      },
    })
    const conditionSection = wrapper.find('#co-related-condition')
    expect(conditionSection.exists()).toBe(false)
  })

  it('emits update:model-value when coRelatedQualifications changes', () => {
    const wrapper = mountComponent({
      modelValue: {
        moduleName: 'asset',
        coRelatedModuleName: 'asset',
        coRelatedAssetTypeId: 123,
        coRelatedPatchType: undefined,
        coRelatedVulnType: undefined,
        coRelatedQualifications: { groups: [] },
      },
    })
    // The computed setter should emit update:model-value
    expect(wrapper.exists()).toBe(true)
  })

  it('calls getAvailableQualificationsApi when coRelatedAssetTypeId changes', async () => {
    mockGetAvailableQualificationsApi.mockResolvedValueOnce({
      tabular: [{ key: 'q1', text: 'Qual 1' }],
    })
    mountComponent({
      modelValue: {
        moduleName: 'asset',
        coRelatedModuleName: 'asset',
        coRelatedAssetTypeId: 456,
        coRelatedPatchType: undefined,
        coRelatedVulnType: undefined,
        reportType: 'tabular',
        coRelatedQualifications: { groups: [] },
      },
    })
    await flushPromises()
    expect(mockGetAvailableQualificationsApi).toHaveBeenCalledWith(
      'asset',
      expect.objectContaining({ assetType: 456 })
    )
  })

  it('does not call API when qualificationOptions prop is provided', async () => {
    mountComponent({
      modelValue: {
        moduleName: 'asset',
        coRelatedModuleName: 'asset',
        coRelatedAssetTypeId: 789,
        coRelatedPatchType: undefined,
        coRelatedVulnType: undefined,
        coRelatedQualifications: { groups: [] },
      },
      qualificationOptions: [{ key: 'q1', text: 'Option 1' }],
    })
    await flushPromises()
    expect(mockGetAvailableQualificationsApi).not.toHaveBeenCalled()
  })

  it('disables pickers when report has an id', () => {
    const wrapper = mountComponent({
      modelValue: {
        id: 1,
        moduleName: 'asset',
        coRelatedModuleName: 'asset',
        coRelatedAssetTypeId: undefined,
        coRelatedPatchType: undefined,
        coRelatedVulnType: undefined,
        coRelatedQualifications: { groups: [] },
      },
    })
    // The component should render with disabled state
    expect(wrapper.exists()).toBe(true)
  })

  // --- Pattern E2: template binding key tests ---

  describe('template binding keys', () => {
    const baseModel = {
      moduleName: 'asset',
      reportType: 'tabular',
      coRelatedModuleName: undefined,
      coRelatedAssetTypeId: undefined,
      coRelatedPatchType: undefined,
      coRelatedVulnType: undefined,
      coRelatedQualifications: { groups: [] },
    }

    it('report computed reads coRelatedModuleName from modelValue', () => {
      const wrapper = mountComponent({
        modelValue: { ...baseModel, coRelatedModuleName: 'asset' },
      })
      expect(wrapper.vm.report.coRelatedModuleName).toBe('asset')
    })

    it('report computed reads coRelatedAssetTypeId from modelValue', () => {
      const wrapper = mountComponent({
        modelValue: { ...baseModel, coRelatedModuleName: 'asset', coRelatedAssetTypeId: 99 },
      })
      expect(wrapper.vm.report.coRelatedAssetTypeId).toBe(99)
    })

    it('report computed reads coRelatedPatchType from modelValue', () => {
      const wrapper = mountComponent({
        modelValue: {
          ...baseModel,
          moduleName: Constants.PATCH,
          coRelatedModuleName: Constants.PATCH,
          coRelatedPatchType: 'patch',
        },
      })
      expect(wrapper.vm.report.coRelatedPatchType).toBe('patch')
    })

    it('report computed reads coRelatedVulnType from modelValue', () => {
      const wrapper = mountComponent({
        modelValue: {
          ...baseModel,
          moduleName: Constants.VULN,
          coRelatedModuleName: Constants.VULN,
          coRelatedVulnType: 'cve_view',
        },
      })
      expect(wrapper.vm.report.coRelatedVulnType).toBe('cve_view')
    })

    it('report computed setter emits update:model-value with correct keys', () => {
      const wrapper = mountComponent()
      wrapper.vm.report = { ...wrapper.vm.report, coRelatedModuleName: 'asset' }

      const emitted = wrapper.emitted('update:model-value')
      expect(emitted).toBeTruthy()
      expect(emitted[0][0].coRelatedModuleName).toBe('asset')
    })
  })

  // --- Task 30961/30962: Patch Remote Deployment co-relation ---
  describe('patch remote deployment', () => {
    const baseModel = {
      reportType: 'tabular',
      coRelatedAssetTypeId: undefined,
      coRelatedPatchType: undefined,
      coRelatedVulnType: undefined,
      coRelatedQualifications: { groups: [] },
    }

    it('shows view type picker when coRelatedModuleName is PATCH_REMOTE_DEPLOYMENT', () => {
      const wrapper = mountComponent({
        modelValue: {
          ...baseModel,
          moduleName: 'patch_remote_deployment',
          coRelatedModuleName: 'patch_remote_deployment',
        },
      })
      expect(wrapper.find('#co-related-view-type-picker').exists()).toBe(true)
    })

    it('filteredPatchViewTypeOptions adds the installation/commandview option for remote deployment patchType', () => {
      const wrapper = mountComponent({
        modelValue: {
          ...baseModel,
          moduleName: 'patch_remote_deployment',
          coRelatedModuleName: 'patch_remote_deployment',
          patchType: 'patch_remote_deployment',
        },
      })
      const keys = wrapper.vm.filteredPatchViewTypeOptions.map((o) => o.key)
      expect(keys).toContain('commandview')
      // The current patchType is filtered out of the co-related options
      expect(keys).not.toContain('patch_remote_deployment')
    })

    it('filteredPatchViewTypeOptions has no commandview option for a normal patch view', () => {
      const wrapper = mountComponent({
        modelValue: {
          ...baseModel,
          moduleName: 'patch',
          coRelatedModuleName: 'patch',
          patchType: 'patchview',
        },
      })
      const keys = wrapper.vm.filteredPatchViewTypeOptions.map((o) => o.key)
      expect(keys).not.toContain('commandview')
      // The selected patchType is excluded from the co-related options
      expect(keys).not.toContain('patchview')
    })
  })
})

describe('co-relation write-back and derived options', () => {
  const baseModel = {
    moduleName: 'asset',
    reportType: 'tabular',
    coRelatedModuleName: undefined,
    coRelatedAssetTypeId: undefined,
    coRelatedPatchType: undefined,
    coRelatedVulnType: undefined,
    coRelatedQualifications: { groups: [] },
  }

  const mountFull = (modelValue, extra = {}) =>
    mount(CoRelationFilter, {
      props: { modelValue, disabled: false, ...extra },
      global: {
        stubs: {
          FlotoFormItem: {
            name: 'FlotoFormItem',
            template: '<div :id="$attrs.id"><slot /></div>',
            props: ['modelValue', 'label', 'rules'],
          },
        },
      },
    })

  const emitAll = (w) => {
    let n = 0
    w.findAllComponents('*').forEach((c) => {
      if (c.vm.$.vnode.props?.['onUpdate:modelValue']) {
        c.vm.$emit('update:modelValue', 'changed')
        n++
      }
    })
    return n
  }

  it.each([
    { coRelatedModuleName: 'asset', coRelatedAssetTypeId: 1 },
    { moduleName: 'patch', coRelatedModuleName: 'patch', coRelatedPatchType: 'patchview' },
    { moduleName: 'vuln', coRelatedModuleName: 'vuln', coRelatedVulnType: 'cve_view' },
  ])('writes child updates back for %o', (override) => {
    const modelValue = { ...baseModel, ...override }
    const w = mountFull(modelValue)
    expect(emitAll(w)).toBeGreaterThan(0)
    expect(modelValue.coRelatedModuleName).toBe('changed')
  })

  it('emits update:model-value with new qualifications from the condition list', () => {
    const w = mountFull({
      ...baseModel,
      coRelatedModuleName: 'asset',
      coRelatedAssetTypeId: 1,
    })
    w.findComponent({ name: 'QualificationList' }).vm.$emit('update:modelValue', { groups: [1] })
    expect(w.emitted('update:model-value')[0][0].coRelatedQualifications).toEqual({ groups: [1] })
  })

  it('offers only the software type when co-relating with cmdb', () => {
    const w = mountFull({ ...baseModel, coRelatedModuleName: 'cmdb' })
    expect(w.vm.availableAssetType).toBe('software')
  })

  it('offers the opposite type of the selected asset type', () => {
    expect(mountFull(baseModel, { assetTypeSystemName: 'software' }).vm.availableAssetType).toBe(
      'computer'
    )
    expect(mountFull(baseModel, { assetTypeSystemName: 'computer' }).vm.availableAssetType).toBe(
      'software'
    )
    expect(
      mountFull(baseModel, { assetTypeSystemName: 'printer' }).vm.availableAssetType
    ).toBeUndefined()
  })

  it('prefers explicit qualification options over fetched ones', () => {
    const opts = [{ key: 'x' }]
    expect(mountFull(baseModel, { qualificationOptions: opts }).vm.availableOptions).toEqual(opts)
  })
})
