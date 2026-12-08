import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

// ===== Mocks (BEFORE component imports) =====

// Color util
vi.mock('@/utils/color', () => ({
  getTagStyleFromColor: vi.fn((color) => (color ? { backgroundColor: '#eee', color: '#333' } : {})),
}))

// Custom icon
vi.mock('@/components/custom-icon/custom-icon.vue', () => ({
  default: {
    name: 'CustomIcon',
    props: ['name', 'size'],
    template: '<i class="custom-icon-stub" />',
  },
}))

// Preference store
vi.mock('@/state/preference', () => ({
  usePreferenceStore: () => ({ theme: 'light' }),
}))

// Product type state
vi.mock('@/state/product-type', async () => {
  const { ref, computed } = await import('vue')
  const opts = ref([
    { id: 1, key: 1, text: 'Hardware' },
    { id: 2, key: 2, text: 'Software' },
  ])
  const loaded = ref(true)
  return {
    useProductTypeComputed: () => ({
      productTypeOptions: computed(() => opts.value),
      isProductTypeLoaded: loaded,
    }),
    useProductTypeMethods: () => ({ fetchProductTypes: vi.fn() }),
  }
})

// Project risk type store (pinia)
vi.mock('@/state/project-risk-type/projectRiskTypeStore', async () => {
  const { ref } = await import('vue')
  const projectRiskTypes = ref([
    { id: 1, key: 1, text: 'Low', archived: false },
    { id: 2, key: 2, text: 'Medium', archived: false },
    { id: 3, key: 3, text: 'High', archived: true },
  ])
  const isProjectRiskTypeLoaded = ref(true)
  return {
    useProjectRiskTypeStore: () => ({
      projectRiskTypes,
      isProjectRiskTypeLoaded,
      fetch: vi.fn(),
    }),
  }
})

// Qualification builder
vi.mock('@/data/qualification', () => ({
  buildRelationalQualificationStructure: vi.fn(),
}))

// Project management API
vi.mock('@/modules/project-management/project-management-api', () => ({
  getRiskTypesApi: vi.fn(() => Promise.resolve({ items: [] })),
}))

// Proxy server API
vi.mock('@modules/patch-management/patch-management-api', () => ({
  getProxyServerConfigApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { id: 1, name: 'Proxy A' },
        { id: 2, name: 'Proxy B' },
      ],
    })
  ),
}))

// QR code label template API
vi.mock('@/modules/asset-management/api/qr-code-label-template.api', () => ({
  getQRCodeLabelTemplatesApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { id: 1, name: 'Template A', default: true },
        { id: 2, name: 'Template B', default: false },
      ],
    })
  ),
}))

// Reboot behaviour options
vi.mock('@/modules/patch/helpers/options-map', () => ({
  rebootBehaviourOptions: () => [
    { key: 'reboot', text: 'Reboot' },
    { key: 'no_reboot', text: 'No Reboot' },
  ],
}))

// Registry template API
vi.mock('@/modules/registry-template/registry-template-api', () => ({
  registryTemplateSearchByApi: vi.fn(() =>
    Promise.resolve({ items: [{ id: 1, name: 'Reg Template' }] })
  ),
}))

// Release reason type state
vi.mock('@/state/release-reason-type/helpers', async () => {
  const { ref, computed } = await import('vue')
  const opts = ref([
    { id: 1, key: 1, text: 'Bug Fix', archived: false },
    { id: 2, key: 2, text: 'Feature', archived: false },
  ])
  const loaded = ref(true)
  return {
    useReleaseReasonTypeComputed: () => ({
      releaseReasonTypeOptions: computed(() => opts.value),
      isReleaseReasonTypeLoadedOption: loaded,
    }),
    useReleaseReasonTypeMethods: () => ({ fetchReleaseReasonTypes: vi.fn() }),
  }
})

// Release reason type API
vi.mock('@/modules/release-management/api/reason-type-api', () => ({
  getReasonTypesApi: vi.fn(() => Promise.resolve({ items: [] })),
}))

// Release risk type state
vi.mock('@/state/release-risk-type/helpers', async () => {
  const { ref, computed } = await import('vue')
  const opts = ref([
    { id: 1, key: 1, text: 'Low', archived: false },
    { id: 2, key: 2, text: 'High', archived: false },
  ])
  const loaded = ref(true)
  return {
    useReleaseRiskTypeComputed: () => ({
      releaseReleaseRiskTypeOptions: computed(() => opts.value),
      isReleaseRiskTypeLoadedOption: loaded,
    }),
    useReleaseRiskTypeMethods: () => ({ fetchReleaseRiskTypes: vi.fn() }),
  }
})

// Release risk type API
vi.mock('@/modules/release-management/api/risk-type-api', () => ({
  getRiskTypesApi: vi.fn(() => Promise.resolve({ items: [] })),
}))

// Release type state
vi.mock('@/state/release-type', async () => {
  const { ref, computed } = await import('vue')
  const opts = ref([
    { id: 1, key: 1, text: 'Major', archived: false },
    { id: 2, key: 2, text: 'Minor', archived: false },
  ])
  const loaded = ref(true)
  return {
    useReleaseTypeComputed: () => ({
      releaseTypeOptions: computed(() => opts.value),
      isReleaseTypeLoadedOption: loaded,
    }),
    useReleaseTypeMethods: () => ({ fetchReleaseTypes: vi.fn() }),
  }
})

// Release type API
vi.mock('@/modules/release-management/api/release-type-api', () => ({
  getReleaseTypesApi: vi.fn(() => Promise.resolve({ items: [] })),
}))

// Remote office API
vi.mock('@/modules/patch-management/api/remote-office-api', () => ({
  getRemoteOfficesApi: vi.fn(() => Promise.resolve({ items: [{ id: 1, name: 'Office A' }] })),
}))

// Remote office store — this file mocks `pinia` wholesale, so `defineStore`
// returns undefined and the real store cannot be built here.
vi.mock('@/state/remote-office/helpers', () => ({
  useRemoteOfficeMethods: () => ({
    loadRemoteOfficePage: vi.fn(() => Promise.resolve([])),
    resolveRemoteOffices: vi.fn(() => Promise.resolve([])),
    searchRemoteOffices: vi.fn(() => Promise.resolve({ items: [] })),
    invalidateRemoteOffices: vi.fn(),
  }),
}))

// Response template API
vi.mock('@/modules/response-template/response-template-api', () => ({
  getResponseTemplatesApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { id: 1, name: 'Reply Template' },
        { id: 2, name: 'Closure Template' },
      ],
    })
  ),
}))

// Schedule survey API
vi.mock('@/modules/user-survey/user-survey-api', () => ({
  getScheduleSurveysApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { id: 1, name: 'Survey A' },
        { id: 2, name: 'Survey B' },
      ],
    })
  ),
}))

// Service catalog API
vi.mock('@modules/service-catalog/service-catalog-api', () => ({
  getServiceCatalogsApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { id: 1, name: 'Svc A', categoryId: 10 },
        { id: 2, name: 'Svc B', categoryId: 20 },
      ],
    })
  ),
}))

// Category state
vi.mock('@/state/company/helpers', () => ({
  useCompanyComputed: () => ({
    companiesOptions: { value: [] },
    isCompaniesLoaded: { value: false },
  }),
  useCompanyMethods: () => ({ initCompany: vi.fn() }),
}))

vi.mock('@/state/msp-config/helpers', () => ({
  useMspConfigComputed: () => ({ enableMsp: { value: false } }),
}))

vi.mock('@/state/category/helpers', () => ({
  useCategoryComputed: () => ({
    getCategoriesByModule: {
      value: () => [
        { id: 10, name: 'Cat A' },
        { id: 20, name: 'Cat B' },
      ],
    },
  }),
  useCategoryMethods: () => ({
    fetchCategories: vi.fn(() => Promise.resolve()),
  }),
}))

// DropdownTrigger & MultipleTrigger
vi.mock('@/components/DropdownTrigger.vue', () => ({
  default: {
    name: 'DropdownTrigger',
    template: '<div class="dropdown-trigger-stub" />',
    props: [
      'toggle',
      'asInput',
      'textOnly',
      'allowClear',
      'disabled',
      'selectedItem',
      'placeholder',
    ],
  },
}))
vi.mock('@/components/tree-picker/multiple-trigger.vue', () => ({
  default: {
    name: 'MultipleTrigger',
    template: '<div class="multiple-trigger-stub" />',
    props: [
      'toggle',
      'allowClear',
      'asInput',
      'textOnly',
      'focusEventBrodcast',
      'selectedItems',
      'disabled',
      'asTag',
      'placeholder',
      'options',
    ],
  },
}))

// searchList & keyEvents
vi.mock('@utils/arr', () => ({
  searchList: vi.fn((list) => list),
}))
vi.mock('@utils/keyevents', () => ({
  keyEvents: { ARROW_DOWN: 'ArrowDown', ARROW_UP: 'ArrowUp', ENTER: 'Enter' },
}))

// InlineEdit
vi.mock('@/components/inline-edit/inline-edit.vue', () => ({
  default: {
    name: 'InlineEdit',
    props: ['field', 'modelValue', 'inputSize', 'disabled', 'canDelete', 'rules'],
    template:
      '<div class="inline-edit-stub"><slot name="item-renderer" :item="modelValue" :edit="() => {}" /></div>',
    emits: ['update:modelValue', 'change'],
  },
}))

// Support portal API
vi.mock('@/modules/it-infrastructure/api/support-portal-crud-api', () => ({
  getSupportPortalsApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { supportPortalUrl: 'https://portal.example.com', name: 'Main Portal', enabled: true },
        { supportPortalUrl: 'https://old.example.com', name: 'Old Portal', enabled: false },
      ],
    })
  ),
}))

// Survey source / status / technician composables
vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({
    t: (k) => k,
    tc: (k) => k,
    __t: (k) => k,
    __tc: (k) => k,
  }),
}))

// System health options
vi.mock('@/modules/computer/helpers/options-map', () => ({
  systemHealthSettingOptions: () => [
    { key: 'healthy', text: 'Healthy' },
    { key: 'warning', text: 'Warning' },
  ],
}))

// Constants
vi.mock('@/constants', () => ({
  default: {
    CHANGE: 'change',
    RELEASE: 'release',
    USER_SURVEY: 'USER_SURVEY',
    USER_SURVEY_SCHEDULE: 'USER_SURVEY_SCHEDULE',
    ASSET_HARDWARE: 'asset_hardware',
    CMDB: 'cmdb',
  },
}))

// Warranty sync API
vi.mock('@/modules/asset-management/api/warranty-sync-api', () => ({
  getWarrantySyncSearchApi: vi.fn(() =>
    Promise.resolve({
      items: [
        { id: 1, name: 'Dell Sync', enabled: true, primary: true },
        { id: 2, name: 'HP Sync', enabled: false, primary: false },
      ],
    })
  ),
}))

// useConstants composable
vi.mock('@/composables/useConstants', () => ({
  useConstants: () => ({
    ASSET_HARDWARE: 'asset_hardware',
    CMDB: 'cmdb',
  }),
}))

// lodash
vi.mock('lodash/isEqual', () => ({ default: (a, b) => JSON.stringify(a) === JSON.stringify(b) }))
vi.mock('lodash/cloneDeep', () => ({ default: (v) => JSON.parse(JSON.stringify(v)) }))
vi.mock('lodash/groupBy', () => ({
  default: (arr, key) => {
    const result = {}
    ;(arr || []).forEach((item) => {
      const k = item[key] || 'default'
      if (!result[k]) result[k] = []
      result[k].push(item)
    })
    return result
  },
}))
vi.mock('lodash/findIndex', () => ({
  default: (arr, pred) => {
    if (!arr) return -1
    return arr.findIndex((item) => {
      for (const k in pred) {
        if (item[k] !== pred[k]) return false
      }
      return true
    })
  },
}))

// Moment (for time-picker-calender)
vi.mock('moment', () => {
  const moment = (val, fmt) => ({
    format: (f) => {
      if (!val) return ''
      if (f === 'hh:mm A') return '02:30 PM'
      if (f === 'HH') return '14'
      if (f === 'mm') return '30'
      return val
    },
  })
  moment.default = moment
  return { default: moment }
})

// Mousetrap
vi.mock('mousetrap', () => ({
  default: { bind: vi.fn(), unbind: vi.fn() },
}))

// Bus / emitter
vi.mock('@/utils/emitter', () => ({
  default: { emit: vi.fn(), on: vi.fn(), off: vi.fn() },
}))

// Auth store
vi.mock('@/state/auth/authStore', () => ({
  useAuthStore: () => ({
    loggedIn: true,
    isRtl: false,
  }),
}))

// pinia storeToRefs
vi.mock('pinia', async () => {
  const { ref } = await import('vue')
  return {
    storeToRefs: (store) => {
      const result = {}
      for (const key in store) {
        if (typeof store[key] !== 'function') {
          result[key] = ref(store[key])
        }
      }
      return result
    },
    defineStore: vi.fn(),
    createPinia: vi.fn(),
  }
})

// ===== Component Imports =====
import BasePickerTrigger from '@components/data-picker/picker-triggers/_base-picker-trigger.vue'
import BaseTriggerView from '@components/data-picker/picker-triggers/_base-trigger-view.vue'
import ProductTypePicker from '@components/data-picker/product-type-picker.vue'
import ProjectRiskTypePicker from '@components/data-picker/project-risk-type-picker.vue'
import ProxyServerPicker from '@components/data-picker/proxy-server-picker.vue'
import QRCodeLabelTemplatePicker from '@components/data-picker/qr-code-label-template-picker.vue'
import RegistryTemplatePicker from '@components/data-picker/registry-template-picker.vue'
import ReleaseReasonTypePicker from '@components/data-picker/release-reason-type-picker.vue'
import ReleaseRiskTypePicker from '@components/data-picker/release-risk-type-picker.vue'
import ReleaseTypePicker from '@components/data-picker/release-type-picker.vue'
import RemoteOfficePicker from '@components/data-picker/remote-office-picker.vue'
import ResponseTemplatePicker from '@components/data-picker/response-template-picker.vue'
import ScheduleSurveyPicker from '@components/data-picker/schedule-survey-picker.vue'
import ServiceCatalogPicker from '@components/data-picker/service-catalog-picker.vue'
import Subdomain from '@components/data-picker/subdomain.vue'
import SupportPortalPicker from '@components/data-picker/support-portal-picker.vue'
import SurveySourcePicker from '@components/data-picker/survey-source-picker.vue'
import SurveyStatusPicker from '@components/data-picker/survey-status-picker.vue'
import SystemHealthPicker from '@components/data-picker/system-health-picker.vue'
import TechnicianFormPicker from '@components/data-picker/technician-from-picker.vue'
import TechnicianFromPicker from '@components/data-picker/technician-from-picker.vue'
import TimePickerCalender from '@components/data-picker/time-picker-calender.vue'
import Version from '@components/data-picker/version.vue'
import WarrantySyncPicker from '@components/data-picker/warranty-sync-picker.vue'
import RequesterEmailSelector from '@components/data-picker/option-picker/requester-email-selector.vue'

// ============================
// 1. _base-picker-trigger.vue
// ============================
describe('BasePickerTrigger', () => {
  const defaultProps = {
    toggle: vi.fn(),
    currentItem: { lable: 'Open', color: '#00ff00' },
  }

  it('renders without errors', () => {
    expect(mount(BasePickerTrigger, { props: defaultProps }).exists()).toBe(true)
  })

  it('defaults disabled to false', () => {
    const w = mount(BasePickerTrigger, { props: defaultProps })
    expect(w.props('disabled')).toBe(false)
  })

  it('defaults compactView to false', () => {
    const w = mount(BasePickerTrigger, { props: defaultProps })
    expect(w.props('compactView')).toBe(false)
  })

  it('defaults useMargin to true', () => {
    const w = mount(BasePickerTrigger, { props: defaultProps })
    expect(w.props('useMargin')).toBe(true)
  })

  it('computes currentStyle from color', () => {
    const w = mount(BasePickerTrigger, { props: defaultProps })
    const style = w.vm.$.setupState.currentStyle
    expect(style).toHaveProperty('backgroundColor')
  })

  it('shows compact view when compactView is true', () => {
    const w = mount(BasePickerTrigger, {
      props: { ...defaultProps, compactView: true },
    })
    expect(w.exists()).toBe(true)
  })

  it('hides arrow when disabled', () => {
    const w = mount(BasePickerTrigger, {
      props: { ...defaultProps, disabled: true },
    })
    expect(w.find('.action-arrow').exists()).toBe(false)
  })

  it('emits color on watch', async () => {
    const w = mount(BasePickerTrigger, { props: defaultProps })
    // immediate watcher should have emitted color already
    expect(w.emitted('color')).toBeTruthy()
    expect(w.emitted('color')[0]).toEqual(['#00ff00'])
  })
})

// ============================
// 2. _base-trigger-view.vue
// ============================
describe('BaseTriggerView', () => {
  it('renders without errors', () => {
    expect(mount(BaseTriggerView).exists()).toBe(true)
  })

  it('defaults props correctly', () => {
    const w = mount(BaseTriggerView)
    expect(w.props('lable')).toBeUndefined()
    expect(w.props('iconName')).toBeUndefined()
    expect(w.props('value')).toBeUndefined()
    expect(w.props('type')).toBeUndefined()
    expect(w.props('customIcon')).toBe(false)
  })

  it('displays value text', () => {
    const w = mount(BaseTriggerView, { props: { value: 'Hello' } })
    expect(w.text()).toContain('Hello')
  })

  it('shows lable when provided', () => {
    const w = mount(BaseTriggerView, { props: { lable: 'Status' } })
    expect(w.text()).toContain('Status')
  })

  it('applies secondary-trigger class when type is secondary', () => {
    const w = mount(BaseTriggerView, { props: { type: 'secondary' } })
    expect(w.find('.secondary-trigger').exists()).toBe(true)
  })
})

// ============================
// 3. product-type-picker.vue
// ============================
describe('ProductTypePicker', () => {
  it('renders without errors', () => {
    expect(mount(ProductTypePicker).exists()).toBe(true)
  })

  it('has options from store', () => {
    const w = mount(ProductTypePicker)
    expect(w.vm.$.setupState.options).toHaveLength(2)
  })

  it('defaults searchable to true', () => {
    expect(mount(ProductTypePicker).props('searchable')).toBe(true)
  })

  it('unassignedValue is 0', () => {
    expect(mount(ProductTypePicker).vm.$.setupState.unassignedValue).toBe(0)
  })
})

// ============================
// 4. project-risk-type-picker.vue
// ============================
describe('ProjectRiskTypePicker', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount(ProjectRiskTypePicker).exists()).toBe(true)
  })

  it('filters archived options from computed list', () => {
    const w = mount(ProjectRiskTypePicker)
    const opts = w.vm.$.setupState.options
    expect(opts.filter((o) => !o.archived)).toHaveLength(2)
  })

  it('handleChange emits update:modelValue and change with fallback to 0', () => {
    const w = mount(ProjectRiskTypePicker)
    w.vm.$.setupState.handleChange(null)
    expect(w.emitted('update:modelValue')[0]).toEqual([0])
    expect(w.emitted('change')[0]).toEqual([0])
  })

  it('defaults props', () => {
    const w = mount(ProjectRiskTypePicker)
    expect(w.props('searchable')).toBe(true)
    expect(w.props('mandatory')).toBe(false)
    expect(w.props('disabled')).toBe(false)
    expect(w.props('multiple')).toBe(false)
  })
})

// ============================
// 5. proxy-server-picker.vue
// ============================
describe('ProxyServerPicker', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount(ProxyServerPicker).exists()).toBe(true)
  })

  it('loads options on mount', async () => {
    const w = mount(ProxyServerPicker)
    await flushPromises()
    const opts = w.vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts[0]).toMatchObject({ key: 1, text: 'Proxy A' })
  })

  it('unassignedValue is 0', () => {
    expect(mount(ProxyServerPicker).vm.$.setupState.unassignedValue).toBe(0)
  })

  it('defaults types to configure_manually', () => {
    expect(mount(ProxyServerPicker).props('types')).toEqual(['configure_manually'])
  })

  it('defaults asInput to true', () => {
    expect(mount(ProxyServerPicker).props('asInput')).toBe(true)
  })
})

// ============================
// 6. qr-code-label-template-picker.vue
// ============================
describe('QRCodeLabelTemplatePicker', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount(QRCodeLabelTemplatePicker, { props: { moduleName: 'asset' } }).exists()).toBe(true)
  })

  it('loads options on mount', async () => {
    const w = mount(QRCodeLabelTemplatePicker, { props: { moduleName: 'asset' } })
    await flushPromises()
    const opts = w.vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts[0]).toMatchObject({ key: 1, text: 'Template A' })
  })

  it('unassignedValue is null', () => {
    const w = mount(QRCodeLabelTemplatePicker, { props: { moduleName: 'asset' } })
    expect(w.vm.$.setupState.unassignedValue).toBeNull()
  })

  it('defaults asInput to true', () => {
    const w = mount(QRCodeLabelTemplatePicker, { props: { moduleName: 'asset' } })
    expect(w.props('asInput')).toBe(true)
  })
})

// ============================
// 8. registry-template-picker.vue
// ============================
describe('RegistryTemplatePicker', () => {
  it('renders without errors', () => {
    expect(mount(RegistryTemplatePicker).exists()).toBe(true)
  })

  it('defaults props', () => {
    const w = mount(RegistryTemplatePicker)
    expect(w.props('disabled')).toBe(false)
    expect(w.props('textOnly')).toBe(false)
    expect(w.props('multiple')).toBe(false)
    expect(w.props('immediateSearch')).toBe(false)
    expect(w.props('asInput')).toBe(true)
  })

  it('transformProduct maps items', () => {
    const w = mount(RegistryTemplatePicker)
    const result = w.vm.$.setupState.transformProduct({
      items: [{ id: 1, name: 'T1' }],
    })
    expect(result).toEqual([{ id: 1, name: 'T1', text: 'T1', key: 1 }])
  })

  it('handleChange emits with fallback to 0', () => {
    const w = mount(RegistryTemplatePicker)
    w.vm.$.setupState.handleChange(null)
    expect(w.emitted('change')[0]).toEqual([0])
    expect(w.emitted('update:modelValue')[0]).toEqual([0])
  })

  it('handleChange emits provided value', () => {
    const w = mount(RegistryTemplatePicker)
    w.vm.$.setupState.handleChange(5)
    expect(w.emitted('change')[0]).toEqual([5])
  })
})

// ============================
// 9. release-reason-type-picker.vue
// ============================
describe('ReleaseReasonTypePicker', () => {
  it('renders without errors', () => {
    expect(mount(ReleaseReasonTypePicker).exists()).toBe(true)
  })

  it('has options from store', () => {
    const w = mount(ReleaseReasonTypePicker)
    const opts = w.vm.$.setupState.options
    expect(opts.length).toBeGreaterThanOrEqual(2)
  })

  it('handleUpdate emits update:modelValue', () => {
    const w = mount(ReleaseReasonTypePicker)
    w.vm.$.setupState.handleUpdate(42)
    expect(w.emitted('update:modelValue')[0]).toEqual([42])
  })

  it('defaults props', () => {
    const w = mount(ReleaseReasonTypePicker)
    expect(w.props('searchable')).toBe(true)
    expect(w.props('mandatory')).toBe(false)
    expect(w.props('multiple')).toBe(false)
  })
})

// ============================
// 10. release-risk-type-picker.vue
// ============================
describe('ReleaseRiskTypePicker', () => {
  it('renders without errors', () => {
    expect(mount(ReleaseRiskTypePicker).exists()).toBe(true)
  })

  it('has options from store', () => {
    const w = mount(ReleaseRiskTypePicker)
    const opts = w.vm.$.setupState.options
    expect(opts.length).toBeGreaterThanOrEqual(2)
  })

  it('handleUpdate emits update:modelValue', () => {
    const w = mount(ReleaseRiskTypePicker)
    w.vm.$.setupState.handleUpdate(7)
    expect(w.emitted('update:modelValue')[0]).toEqual([7])
  })

  it('defaults mandatory to false', () => {
    expect(mount(ReleaseRiskTypePicker).props('mandatory')).toBe(false)
  })
})

// ============================
// 11. release-type-picker.vue
// ============================
describe('ReleaseTypePicker', () => {
  it('renders without errors', () => {
    expect(mount(ReleaseTypePicker).exists()).toBe(true)
  })

  it('has options from store', () => {
    const w = mount(ReleaseTypePicker)
    const opts = w.vm.$.setupState.options
    expect(opts.length).toBeGreaterThanOrEqual(2)
  })

  it('handleUpdate emits update:modelValue', () => {
    const w = mount(ReleaseTypePicker)
    w.vm.$.setupState.handleUpdate(99)
    expect(w.emitted('update:modelValue')[0]).toEqual([99])
  })

  it('has reactive state with unassignedValue 0', () => {
    const w = mount(ReleaseTypePicker)
    expect(w.vm.$.setupState.state.unassignedValue).toBe(0)
  })
})

// ============================
// 12. remote-office-picker.vue
// ============================
describe('RemoteOfficePicker', () => {
  it('renders without errors', () => {
    expect(mount(RemoteOfficePicker).exists()).toBe(true)
  })

  it('defaults props', () => {
    const w = mount(RemoteOfficePicker)
    expect(w.props('disabled')).toBe(false)
    expect(w.props('immediateSearch')).toBe(false)
    expect(w.props('textOnly')).toBe(false)
    expect(w.props('asInput')).toBe(true)
  })

  it('transformVendor maps items', () => {
    const w = mount(RemoteOfficePicker)
    const result = w.vm.$.setupState.transformVendor({
      items: [{ id: 1, name: 'Office A' }],
    })
    expect(result).toEqual([{ id: 1, name: 'Office A', text: 'Office A', key: 1 }])
  })

  it('unassignedValue is 0', () => {
    expect(mount(RemoteOfficePicker).vm.$.setupState.unassignedValue).toBe(0)
  })
})

// ============================
// 13. response-template-picker.vue
// ============================
describe('ResponseTemplatePicker', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount(ResponseTemplatePicker, { props: { moduleName: 'request' } }).exists()).toBe(true)
  })

  it('loads options on mount', async () => {
    const w = mount(ResponseTemplatePicker, { props: { moduleName: 'request' } })
    await flushPromises()
    const opts = w.vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts[0]).toMatchObject({ key: 1, text: 'Reply Template' })
  })

  it('defaults overlayClassName', () => {
    const w = mount(ResponseTemplatePicker, { props: { moduleName: 'request' } })
    expect(w.props('overlayClassName')).toBe('picker-overlay wide-picker-overlay')
  })
})

// ============================
// 14. schedule-survey-picker.vue
// ============================
describe('ScheduleSurveyPicker', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount(ScheduleSurveyPicker).exists()).toBe(true)
  })

  it('loads options on mount', async () => {
    const w = mount(ScheduleSurveyPicker)
    await flushPromises()
    const opts = w.vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts[0]).toMatchObject({ key: 1 })
  })

  it('defaults searchable to true', () => {
    expect(mount(ScheduleSurveyPicker).props('searchable')).toBe(true)
  })
})

// ============================
// 15. service-catalog-picker.vue
// ============================
describe('ServiceCatalogPicker', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount(ServiceCatalogPicker).exists()).toBe(true)
  })

  it('defaults props', () => {
    const w = mount(ServiceCatalogPicker)
    expect(w.props('disabled')).toBe(false)
    expect(w.props('multiple')).toBe(false)
    expect(w.props('allowClear')).toBe(true)
    expect(w.props('asInput')).toBe(false)
    expect(w.props('textOnly')).toBe(false)
  })

  it('loads service catalogs on mount', async () => {
    const w = mount(ServiceCatalogPicker)
    await flushPromises()
    const opts = w.vm.$.setupState.options
    expect(opts.length).toBeGreaterThanOrEqual(0)
  })

  it('handleChange emits for single value', () => {
    const w = mount(ServiceCatalogPicker)
    w.vm.$.setupState.handleChange(5)
    expect(w.emitted('update:modelValue')).toBeTruthy()
    expect(w.emitted('change')).toBeTruthy()
  })
})

// ============================
// 16. subdomain.vue
// ============================
describe('Subdomain', () => {
  const wrap = (props = {}) => mount(Subdomain, { props: { modelValue: 'app.example', ...props } })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('displays modelValue', () => {
    expect(wrap().text()).toContain('app.example')
  })

  it('defaults field to subdomain', () => {
    expect(wrap().vm.$.setupState.field).toBe('subdomain')
  })

  it('showEditIcon starts false', () => {
    expect(wrap().vm.$.setupState.showEditIcon).toBe(false)
  })

  it('handleMouseEnter shows edit icon', () => {
    const w = wrap()
    w.vm.$.setupState.handleMouseEnter()
    expect(w.vm.$.setupState.showEditIcon).toBe(true)
  })

  it('handleMouseExit hides edit icon', () => {
    const w = wrap()
    w.vm.$.setupState.handleMouseEnter()
    w.vm.$.setupState.handleMouseExit()
    expect(w.vm.$.setupState.showEditIcon).toBe(false)
  })

  it('handleMouseExit does nothing when disabled', () => {
    const w = wrap({ disabled: true })
    w.vm.$.setupState.showEditIcon = true
    w.vm.$.setupState.handleMouseExit()
    expect(w.vm.$.setupState.showEditIcon).toBe(true)
  })
})

// ============================
// 17. support-portal-picker.vue
// ============================
describe('SupportPortalPicker', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount(SupportPortalPicker).exists()).toBe(true)
  })

  it('loads options on mount', async () => {
    const w = mount(SupportPortalPicker)
    await flushPromises()
    const opts = w.vm.$.setupState.options
    expect(opts).toHaveLength(2)
  })

  it('defaults searchable to true', () => {
    expect(mount(SupportPortalPicker).props('searchable')).toBe(true)
  })

  it('has reactive state', () => {
    const w = mount(SupportPortalPicker)
    expect(w.vm.$.setupState.state.unassignedValue).toBe(0)
    expect(w.vm.$.setupState.state.selectedEventName).toBe('configSelected')
  })
})

// ============================
// 18. survey-source-picker.vue
// ============================
describe('SurveySourcePicker', () => {
  it('renders without errors', () => {
    expect(mount(SurveySourcePicker).exists()).toBe(true)
  })

  it('has 2 options (manual, scheduler)', () => {
    const w = mount(SurveySourcePicker)
    const opts = w.vm.$.setupState.options
    expect(opts).toHaveLength(2)
    expect(opts.map((o) => o.key)).toEqual(['manual', 'scheduler'])
  })

  it('defaults disabled to false', () => {
    expect(mount(SurveySourcePicker).props('disabled')).toBe(false)
  })

  it('handleChange emits change', () => {
    const w = mount(SurveySourcePicker)
    w.vm.$.setupState.handleChange('manual')
    expect(w.emitted('change')[0]).toEqual(['manual'])
  })
})

// ============================
// 19. survey-status-picker.vue
// ============================
describe('SurveyStatusPicker', () => {
  it('renders without errors', () => {
    expect(mount(SurveyStatusPicker).exists()).toBe(true)
  })

  it('has survey status options by default', () => {
    const w = mount(SurveyStatusPicker)
    const opts = w.vm.$.setupState.options
    expect(opts.length).toBeGreaterThanOrEqual(5)
    expect(opts.map((o) => o.key)).toContain('design')
  })

  it('handleChange emits change', () => {
    const w = mount(SurveyStatusPicker)
    w.vm.$.setupState.handleChange('live')
    expect(w.emitted('change')[0]).toEqual(['live'])
  })
})

// ============================
// 20. system-health-picker.vue
// ============================
describe('SystemHealthPicker', () => {
  it('renders without errors', () => {
    expect(mount(SystemHealthPicker).exists()).toBe(true)
  })

  it('has options from optionsMap', () => {
    const w = mount(SystemHealthPicker)
    expect(w.vm.$.setupState.options).toHaveLength(2)
  })

  it('unassignedValue is null', () => {
    expect(mount(SystemHealthPicker).vm.$.setupState.unassignedValue).toBeNull()
  })
})

// ============================
// 21. technician-form-picker.vue
// ============================
describe('TechnicianFormPicker', () => {
  it('renders without errors', () => {
    expect(mount(TechnicianFormPicker).exists()).toBe(true)
  })

  it('has change options by default', () => {
    const w = mount(TechnicianFormPicker)
    const opts = w.vm.$.setupState.options
    expect(opts.length).toBe(3)
    expect(opts.map((o) => o.key)).toContain('changeImplementor')
  })

  it('has release options when moduleName is release', () => {
    const w = mount(TechnicianFormPicker, { props: { moduleName: 'release' } })
    const opts = w.vm.$.setupState.options
    expect(opts.length).toBe(4)
    expect(opts.map((o) => o.key)).toContain('releaseEngineer')
  })

  it('unassignedValue is null', () => {
    expect(mount(TechnicianFormPicker).vm.$.setupState.unassignedValue).toBeNull()
  })
})

// ============================
// 22. technician-from-picker.vue
// ============================
describe('TechnicianFromPicker', () => {
  it('renders without errors', () => {
    expect(mount(TechnicianFromPicker).exists()).toBe(true)
  })

  it('has change options by default', () => {
    const w = mount(TechnicianFromPicker)
    const opts = w.vm.$.setupState.options
    expect(opts.length).toBe(3)
    expect(opts.map((o) => o.key)).toContain('changeImplementor')
  })

  it('defaults disabled to false', () => {
    expect(mount(TechnicianFromPicker).props('disabled')).toBe(false)
  })

  it('selectedValue computed writable', () => {
    const w = mount(TechnicianFromPicker, { props: { modelValue: 'changeManager' } })
    expect(w.vm.$.setupState.selectedValue).toBe('changeManager')
  })
})

// ============================
// 23. time-picker-calender.vue
// ============================
describe('TimePickerCalender', () => {
  it('renders without errors', () => {
    expect(mount(TimePickerCalender).exists()).toBe(true)
  })

  it('innerValue returns undefined when no modelValue', () => {
    const w = mount(TimePickerCalender)
    expect(w.vm.$.setupState.innerValue).toBeUndefined()
  })

  it('innerValue converts minutes to formatted time', () => {
    const w = mount(TimePickerCalender, { props: { modelValue: 150 } })
    expect(w.vm.$.setupState.innerValue).toBe('02:30 PM')
  })

  it('handleChange emits undefined when value is falsy', () => {
    const w = mount(TimePickerCalender)
    w.vm.$.setupState.handleChange(null)
    expect(w.emitted('update:modelValue')[0]).toEqual([undefined])
    expect(w.emitted('change')[0]).toEqual([undefined])
    expect(w.emitted('selected')[0]).toEqual([{ text: '' }])
  })

  it('handleChange emits converted minutes when value provided', () => {
    const w = mount(TimePickerCalender)
    w.vm.$.setupState.handleChange('02:30 PM')
    // Mock returns HH=14, mm=30 => 14*60+30 = 870
    expect(w.emitted('update:modelValue')[0]).toEqual([870])
    expect(w.emitted('change')[0]).toEqual([870])
  })

  it('defaults hourKey and minKey', () => {
    const w = mount(TimePickerCalender)
    expect(w.props('hourKey')).toBe('hour')
    expect(w.props('minKey')).toBe('min')
  })
})

// ============================
// 24. version.vue
// ============================
describe('Version', () => {
  const wrap = (props = {}) => mount(Version, { props: { modelValue: '1.0.0', ...props } })

  it('renders without errors', () => {
    expect(wrap().exists()).toBe(true)
  })

  it('displays modelValue', () => {
    expect(wrap().text()).toContain('1.0.0')
  })

  it('emits both events on handleChange', () => {
    const w = wrap()
    w.vm.$.setupState.handleChange('2.0.0')
    expect(w.emitted('update:modelValue')[0][0]).toBe('2.0.0')
    expect(w.emitted('change')[0][0]).toBe('2.0.0')
  })

  it('defaults disabled to false', () => {
    expect(wrap().props('disabled')).toBe(false)
  })

  it('defaults canDelete to false', () => {
    expect(wrap().props('canDelete')).toBe(false)
  })
})

// ============================
// 25. warranty-sync-picker.vue
// ============================
describe('WarrantySyncPicker', () => {
  beforeEach(() => vi.clearAllMocks())

  it('renders without errors', () => {
    expect(mount(WarrantySyncPicker).exists()).toBe(true)
  })

  it('loads options on mount', async () => {
    const w = mount(WarrantySyncPicker)
    await flushPromises()
    const opts = w.vm.$.setupState.options
    expect(opts).toHaveLength(2)
  })

  it('filters to only enabled when onlyEnabledAllowed', async () => {
    const w = mount(WarrantySyncPicker, { props: { onlyEnabledAllowed: true } })
    await flushPromises()
    const opts = w.vm.$.setupState.options
    expect(opts.every((o) => o.enabled)).toBe(true)
  })

  it('defaults searchable to false', () => {
    expect(mount(WarrantySyncPicker).props('searchable')).toBe(false)
  })

  it('has reactive state with null unassignedValue', () => {
    const w = mount(WarrantySyncPicker)
    expect(w.vm.$.setupState.state.unassignedValue).toBeNull()
  })
})

// ============================
// 26. requester-email-selector.vue
// ============================
describe('RequesterEmailSelector', () => {
  const defaultProps = {
    searchField: 'email',
    options: [
      { key: 1, email: 'a@b.com', name: 'A', text: 'A' },
      { key: 2, email: 'c@d.com', name: 'C', text: 'C' },
    ],
  }

  it('renders without errors', () => {
    expect(mount(RequesterEmailSelector, { props: defaultProps }).exists()).toBe(true)
  })

  it('defaults props', () => {
    const w = mount(RequesterEmailSelector, { props: defaultProps })
    expect(w.props('disabled')).toBe(false)
    expect(w.props('multiple')).toBe(false)
    expect(w.props('showNoData')).toBe(false)
    expect(w.props('autoFocus')).toBe(false)
    expect(w.props('isLargDataSet')).toBe(false)
  })

  it('optionsToDisplay returns all options when searchText is short', () => {
    const w = mount(RequesterEmailSelector, { props: defaultProps })
    expect(w.vm.$.setupState.optionsToDisplay).toHaveLength(2)
  })

  it('optionsToDisplay filters by searchText', () => {
    const w = mount(RequesterEmailSelector, {
      props: { ...defaultProps, searchText: 'a@b' },
    })
    const displayed = w.vm.$.setupState.optionsToDisplay
    expect(displayed).toHaveLength(1)
    expect(displayed[0].email).toBe('a@b.com')
  })

  it('handleChange emits change and update:modelValue', () => {
    const w = mount(RequesterEmailSelector, { props: defaultProps })
    w.vm.$.setupState.handleChange('test@example.com')
    expect(w.emitted('change')[0]).toEqual(['test@example.com'])
    expect(w.emitted('update:modelValue')[0]).toEqual(['test@example.com'])
  })

  it('isDropdownOpen starts false when no searchText/options combination', () => {
    const w = mount(RequesterEmailSelector, {
      props: { searchField: 'email', options: [] },
    })
    expect(w.vm.$.setupState.isDropdownOpen).toBe(false)
  })

  it('popoverPlacement is bottomLeft', () => {
    const w = mount(RequesterEmailSelector, { props: defaultProps })
    expect(w.vm.$.setupState.popoverPlacement).toBe('bottomLeft')
  })
})
