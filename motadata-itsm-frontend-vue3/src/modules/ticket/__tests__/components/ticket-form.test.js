import { describe, it, expect, vi, beforeEach } from 'vitest'
import { shallowMount, flushPromises } from '@vue/test-utils'
import { nextTick } from 'vue'

const { mockErrorNotification } = vi.hoisted(() => ({ mockErrorNotification: vi.fn() }))
vi.mock('@ui', () => ({ errorNotification: (...a) => mockErrorNotification(...a) }))
// Stub the heavy child chain so the real @ui (which the conversion forms keep) is not
// pulled in transitively — the SUT then only needs the mocked errorNotification.
vi.mock('@/components/form-consumer.vue', () => ({
  default: {
    name: 'FormConsumer',
    template:
      '<div class="stub-FormConsumer"><slot name="submit" /><slot name="reset" /><slot name="additional-fields" :field-rules-state="{}" /></div>',
  },
}))
vi.mock('@components/form-helper/form-helper-provider.vue', () => ({
  default: { name: 'FormHelperProvider', template: '<div><slot /></div>' },
}))
vi.mock('@/modules/ticket/components/link-asset-drawer.vue', () => ({
  default: {
    name: 'LinkAssetDrawer',
    props: ['moduleName', 'defaultSelectedAssets', 'isDisabled'],
    emits: ['change'],
    template: '<button class="stub-link-asset" />',
  },
}))

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useRoute: () => ({ params: { ticketType: 'request', id: '1' }, query: {}, meta: {} }),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('vue-i18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
  createI18n: vi.fn(() => ({
    global: {
      mergeLocaleMessage: vi.fn(),
      setLocaleMessage: vi.fn(),
      getLocaleMessage: vi.fn(() => ({})),
      locale: { value: 'en' },
      fallbackLocale: { value: 'en' },
      t: (k) => k,
    },
    install: vi.fn(),
  })),
}))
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
const mockRequestFields = vi.hoisted(() => vi.fn(() => []))
const mockProblemFields = vi.hoisted(() => vi.fn(() => []))
vi.mock('@state/form/helpers', () => ({
  useFormComputed: () => ({
    requestLoading: { loading: { value: false } },
    requestForm: { value: { fields: [] } },
    problemForm: { value: { fields: [] } },
    requestFields: mockRequestFields,
    changeFields: vi.fn(() => []),
    releaseFields: vi.fn(() => []),
    problemFields: mockProblemFields,
  }),
}))
vi.mock('@/state/license', () => ({
  useLicenseComputed: () => ({ availableModules: { value: ['request', 'asset', 'cmdb'] } }),
}))
vi.mock('@/state/preference/helpers', () => ({
  usePreferenceComputed: () => ({ tenantPrefrences: { value: {} } }),
}))
vi.mock('@data/form-rules', () => ({ formRulesSupportedModules: ['request'] }))
vi.mock('@/composables/useInitFormStores', () => ({
  useInitFormStores: () => vi.fn().mockResolvedValue({}),
}))

import TicketForm from '../../components/ticket-form.vue'

describe('ticket-form.vue', () => {
  const mount = (props = {}) =>
    shallowMount(TicketForm, {
      props: { moduleName: 'request', withSubmit: true, ...props },
    })

  beforeEach(() => vi.clearAllMocks())

  it('renders the component', () => {
    const wrapper = mount()
    expect(wrapper.exists()).toBe(true)
  })

  it('has a ticket-form-container div', () => {
    const wrapper = mount()
    expect(wrapper.find('.ticket-form-container').exists()).toBe(true)
  })

  it('exposes submit method', () => {
    const wrapper = mount()
    expect(typeof wrapper.vm.submit).toBe('function')
  })

  it('emits data-fetching on initial data loading change', () => {
    const wrapper = mount()
    expect(wrapper.emitted('data-fetching')).toBeTruthy()
  })

  it('initializes selectedAssets from defaultSelectedAssets prop', () => {
    const assets = [{ id: 1, model: 'laptop' }]
    const wrapper = mount({ defaultSelectedAssets: assets })
    expect(wrapper.vm.selectedAssets).toEqual(assets)
  })

  // --- Mandatory Link Asset / Link CI validation on submit (bug fix: Create Incident) ---

  it('shows error and blocks submit when Link Asset is mandatory and none selected', async () => {
    const wrapper = mount()
    await flushPromises()
    const fc = wrapper.findComponent({ name: 'FormConsumer' })
    fc.vm.$emit('submit', { subject: 'x' }, { linkAssetIds: { mandatory: true } })
    await nextTick()
    expect(mockErrorNotification).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('submit')).toBeFalsy()
  })

  it('shows error and blocks submit when Link CI is mandatory and none selected', async () => {
    const wrapper = mount()
    await flushPromises()
    const fc = wrapper.findComponent({ name: 'FormConsumer' })
    fc.vm.$emit('submit', { subject: 'x' }, { linkCiIds: { mandatory: true } })
    await nextTick()
    expect(mockErrorNotification).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('submit')).toBeFalsy()
  })

  it('emits submit when a mandatory Link Asset has a selection', async () => {
    const wrapper = mount({ defaultSelectedAssets: [{ id: 1, model: 'laptop' }] })
    await flushPromises()
    const fc = wrapper.findComponent({ name: 'FormConsumer' })
    fc.vm.$emit('submit', { subject: 'x' }, { linkAssetIds: { mandatory: true } })
    await nextTick()
    expect(mockErrorNotification).not.toHaveBeenCalled()
    expect(wrapper.emitted('submit')).toBeTruthy()
  })

  it('emits submit when Link Asset is mandatory but hidden by a form rule', async () => {
    const wrapper = mount()
    await flushPromises()
    const fc = wrapper.findComponent({ name: 'FormConsumer' })
    fc.vm.$emit('submit', { subject: 'x' }, { linkAssetIds: { mandatory: true, hide: true } })
    await nextTick()
    expect(mockErrorNotification).not.toHaveBeenCalled()
    expect(wrapper.emitted('submit')).toBeTruthy()
    expect(wrapper.emitted('submit')[0][0].linkAssetIds).toEqual([])
  })

  it('emits submit when Link CI is mandatory but hidden by a form rule', async () => {
    const wrapper = mount()
    await flushPromises()
    const fc = wrapper.findComponent({ name: 'FormConsumer' })
    fc.vm.$emit('submit', { subject: 'x' }, { linkCiIds: { mandatory: true, hide: true } })
    await nextTick()
    expect(mockErrorNotification).not.toHaveBeenCalled()
    expect(wrapper.emitted('submit')).toBeTruthy()
    expect(wrapper.emitted('submit')[0][0].linkCiIds).toEqual([])
  })

  it('emits submit when Link Asset is not mandatory', async () => {
    const wrapper = mount()
    await flushPromises()
    const fc = wrapper.findComponent({ name: 'FormConsumer' })
    fc.vm.$emit('submit', { subject: 'x' }, {})
    await nextTick()
    expect(mockErrorNotification).not.toHaveBeenCalled()
    expect(wrapper.emitted('submit')).toBeTruthy()
  })

  // Requester-editing enhancement: requester and api field exclusion are decoupled.
  const lastRequestExclude = () => {
    const calls = mockRequestFields.mock.calls
    return (calls[calls.length - 1][0] || {}).exclude || []
  }

  it('includes the requester field by default (useRequester defaults to true)', () => {
    // Mocks are reset by the global beforeEach(vi.clearAllMocks); no per-test clear needed.
    mount()
    expect(lastRequestExclude()).not.toContain('requester')
  })

  it('excludes the requester field when useRequester is false', () => {
    mount({ useRequester: false })
    expect(lastRequestExclude()).toContain('requester')
  })

  it('does NOT exclude api fields when only useRequester is false (decoupled from requester)', () => {
    // Regression guard: previously requester+api were excluded together.
    mount({ useRequester: false })
    expect(lastRequestExclude()).not.toContain('api')
  })

  it('excludes api fields only when useApiField is false, independent of requester', () => {
    mount({ useRequester: false, useApiField: false })
    const exclude = lastRequestExclude()
    expect(exclude).toContain('requester')
    expect(exclude).toContain('api')
  })

  it('can hide api fields while keeping the requester field (edit-drawer config)', () => {
    mount({ useRequester: true, useApiField: false })
    const exclude = lastRequestExclude()
    expect(exclude).not.toContain('requester')
    expect(exclude).toContain('api')
  })

  it('excludes requesterid (not requester) for the problem module when useRequester is false', () => {
    mount({ moduleName: 'problem', useRequester: false })
    const calls = mockProblemFields.mock.calls
    const exclude = (calls[calls.length - 1][0] || {}).exclude || []
    expect(exclude).toContain('requesterid')
  })

  describe('field search', () => {
    const FIELDS = [
      { id: 'a', title: 'Subject', type: 'text', order: 1 },
      {
        id: 's',
        title: 'Extra',
        type: 'section',
        order: 2,
        fields: [
          { id: 'b', title: 'Category', type: 'text' },
          { id: 'c', title: 'Cost centre', type: 'text' },
        ],
      },
    ]

    it('hands the search query to the form consumer', () => {
      mockRequestFields.mockReturnValue(FIELDS)
      const wrapper = mount({ searchQuery: 'cat' })
      expect(wrapper.findComponent({ name: 'FormConsumer' }).attributes('search-query')).toBe('cat')
    })

    it('exposes how many fields match the query out of all of them', () => {
      mockRequestFields.mockReturnValue(FIELDS)
      const wrapper = mount({ searchQuery: 'cat' })
      expect(wrapper.vm.totalFieldCount).toBe(3)
      expect(wrapper.vm.visibleFieldCount).toBe(1)
    })

    it('counts every field when there is no query', () => {
      mockRequestFields.mockReturnValue(FIELDS)
      const wrapper = mount()
      expect(wrapper.vm.visibleFieldCount).toBe(3)
    })
  })
})
