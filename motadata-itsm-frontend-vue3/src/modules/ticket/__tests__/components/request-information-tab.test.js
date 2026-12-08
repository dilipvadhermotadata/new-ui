import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount } from '@vue/test-utils'

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'request', id: '1' }, query: {}, meta: {} }),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@composables/useConstants', () => ({
  useConstants: () => ({
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    TASK: 'task',
    ASSET: 'asset',
    CMDB: 'cmdb',
    PURCHASE: 'purchase',
    FEEDBACK: 'feedback',
    SERVICE_CATALOG: 'servicecatalog',
  }),
}))
vi.mock('@constants', () => ({
  default: {
    REQUEST: 'request',
    PROBLEM: 'problem',
    CHANGE: 'change',
    RELEASE: 'release',
    TASK: 'task',
    ASSET: 'asset',
    CMDB: 'cmdb',
    PURCHASE: 'purchase',
    SERVICE_CATALOG: 'servicecatalog',
  },
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((m, n) => ({ name: n ? `${m}.${n}` : m })),
    getRoute: vi.fn((n) => ({ name: n })),
    setCurrentModule: vi.fn(),
  }),
}))
vi.mock('@utils/get-module-translator', () => ({
  getRootTranslator: vi.fn(() => (key) => key),
  getRootPluaralTranslator: vi.fn(() => (key) => key),
  getModuleTranslator: vi.fn(() => (key) => key),
  getModulePluaralTranslator: vi.fn(() => (key) => key),
}))
vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => ({ user: { value: { id: 1 } }, isPortalLogin: { value: false } }),
}))
vi.mock('@/state/category', () => ({
  useCategoryComputed: () => ({ getCategoriesByModule: { value: vi.fn(() => []) } }),
}))
vi.mock('@/state/category/categoryStore', () => ({ useCategoryStore: () => ({ fetch: vi.fn() }) }))
vi.mock('@/modules/service-catalog/service-catalog-api', () => ({
  getServiceCatalogApi: vi
    .fn()
    .mockResolvedValue({ id: 1, name: 'Service', serviceDescription: 'Desc', categoryId: 1 }),
  getServiceCatalogDetailApi: vi
    .fn()
    .mockResolvedValue({ id: 1, name: 'Service', serviceDescription: 'Desc', categoryId: 1 }),
}))
vi.mock('@/modules/form/form-api', () => ({
  getFormApi: vi.fn().mockResolvedValue({ id: 1, fields: [] }),
}))
vi.mock('@data/form', () => ({ flattenFields: vi.fn(() => []) }))
vi.mock('@/modules/support-portal/helpers/field-access', () => ({
  getFieldByRequesterAccess: vi.fn(() => []),
}))
vi.mock('@/modules/custom-rules/custom-rules-api', () => ({
  getServiceCatalogCustomRulesInfoApi: vi.fn().mockResolvedValue({}),
}))
vi.mock('../../ticket-api', () => ({ updateApi: vi.fn().mockResolvedValue({}) }))
vi.mock('@/utils/emitter', () => ({ default: { on: vi.fn(), off: vi.fn(), emit: vi.fn() } }))
vi.mock('@data/form-rules', () => ({ formRulesSupportedModules: ['request'] }))
vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({ formatCurrency: vi.fn(() => '$0') }),
}))

import RequestInformationTab from '../../components/request-information-tab.vue'

describe('request-information-tab.vue', () => {
  const defaultProps = {
    resource: { id: 1, serviceCatalogId: 10 },
    disabled: false,
  }

  const mount = (props = {}) =>
    shallowMount(RequestInformationTab, {
      props: { ...defaultProps, ...props },
      global: {
        provide: {
          formRulesContext: {
            fieldRulesState: {},
            hasServiceCatalogFormRules: false,
          },
        },
      },
    })

  beforeEach(() => vi.clearAllMocks())

  it('renders the component', () => {
    const wrapper = mount()
    expect(wrapper.exists()).toBe(true)
  })

  it('renders content loader', () => {
    const wrapper = mount()
    expect(wrapper.find('.stub-FlotoContentLoader').exists()).toBe(true)
  })

  it('initializes loading as true', () => {
    const wrapper = mount()
    expect(wrapper.vm.loading).toBe(true)
  })

  it('emits edit-request-info-tab on edit when not disabled', () => {
    const wrapper = mount()
    wrapper.vm.handleEditCustomField()
    expect(wrapper.emitted('edit-request-info-tab')).toHaveLength(1)
  })

  it('does not emit edit-request-info-tab when disabled', () => {
    const wrapper = mount({ disabled: true })
    wrapper.vm.handleEditCustomField()
    expect(wrapper.emitted('edit-request-info-tab')).toBeUndefined()
  })

  // A disabled form never binds the script helper; read-only mode lets on-load
  // scripts relabel options (e.g. localized dropdown labels) in the saved view.
  describe('script helper', () => {
    const findHelper = (props) =>
      shallowMount(RequestInformationTab, {
        props: { ...defaultProps, ...props },
        global: {
          renderStubDefaultSlot: true,
          provide: { formRulesContext: { fieldRulesState: {}, hasServiceCatalogFormRules: false } },
        },
      }).findComponent({ name: 'FormHelperProvider' })

    it('is read-only while the form is disabled', () => {
      expect(findHelper({ disabled: true }).props('readOnly')).toBe(true)
    })

    it('stays writable while the form is editable', () => {
      expect(findHelper({ disabled: false }).props('readOnly')).toBeFalsy()
    })

    it('keeps the flag off a plain element when no helper is mounted', () => {
      const wrapper = shallowMount(RequestInformationTab, {
        props: { ...defaultProps, disabled: true, useFormHelpterProvider: false },
        global: {
          renderStubDefaultSlot: true,
          provide: { formRulesContext: { fieldRulesState: {}, hasServiceCatalogFormRules: false } },
        },
      })
      expect(wrapper.findComponent({ name: 'FormHelperProvider' }).exists()).toBe(false)
      expect(wrapper.vm.runsReadOnlyScripts).toBe(false)
      expect(wrapper.findAll('[read-only]')).toHaveLength(0)
    })
  })
})
