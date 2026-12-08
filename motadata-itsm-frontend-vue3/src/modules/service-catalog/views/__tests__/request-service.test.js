import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const mockPush = vi.fn()
const mockReplace = vi.fn()

vi.mock('vue-router', () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, back: vi.fn() }),
  useRoute: () => ({ params: { id: '10' }, query: {}, meta: {}, name: '' }),
  onBeforeRouteLeave: vi.fn(),
}))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ t: (k) => k, tc: (k) => k }),
}))

const { authState, portalConfigState, licenseState } = vi.hoisted(() => ({
  licenseState: { availableModules: { value: [] } },
  authState: {
    loggedIn: { value: true },
    isPortalLogin: { value: false },
    user: { value: { id: 1, name: 'Test User', email: 'test@test.com' } },
  },
  portalConfigState: {
    allowGuestToRequestForService: { value: false },
    allowRequesterToCreateRequestBehalfOfOtherRequester: { value: false },
  },
}))

vi.mock('@/state/auth/helpers', () => ({
  useAuthComputed: () => authState,
}))

vi.mock('@/state/preference', () => ({
  usePreferenceComputed: () => ({
    tenantPrefrences: { EnablePriorityMatrix: { value: false } },
  }),
}))

vi.mock('@/state/support-portal-config', () => ({
  useSupportPortalConfigComputed: () => portalConfigState,
}))

vi.mock('@/state/license', () => ({
  useLicenseComputed: () => licenseState,
}))

vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: vi.fn((mod, route, opts) => ({ name: `${mod}.${route}`, ...opts })),
  }),
}))

const mockGetServiceCatalogApi = vi.fn().mockResolvedValue({
  id: 10,
  name: 'Test Service',
  image: '/img.png',
  serviceDescription: 'Desc',
})
const mockCreateServiceRequestApi = vi.fn().mockResolvedValue({ id: 5, requesterId: 1 })
vi.mock('../../service-catalog-api', () => ({
  getServiceCatalogApi: (...args) => mockGetServiceCatalogApi(...args),
  createServiceRequestApi: (...args) => mockCreateServiceRequestApi(...args),
}))

vi.mock('@/modules/form/form-api', () => ({
  getFormApi: vi.fn().mockResolvedValue({ id: 1, fields: [], systemFields: [] }),
}))

vi.mock('@/state/field-mapping/api', () => ({
  getFieldMappingApi: vi.fn().mockResolvedValue({}),
}))

vi.mock('@/data/form', () => ({
  nestFields: vi.fn((f) => f),
  flattenFields: vi.fn((f) => f || []),
}))

vi.mock('@/modules/support-portal/helpers/field-access', () => ({
  getFieldByRequesterAccess: vi.fn((fields) => fields),
}))

vi.mock('@/modules/asset/asset-api', () => ({
  getAssetCiByUserIdApi: vi.fn().mockResolvedValue({ items: [] }),
}))

vi.mock('../../utils/requester-field-data', () => ({
  requesterField: () => ({
    id: 5,
    paramName: 'requesterId',
    inputType: 'requesterid',
    useOnPortal: true,
  }),
  requesterEmailField: () => ({
    id: 5,
    paramName: 'requester',
    inputType: 'requester',
    useOnPortal: true,
  }),
}))

vi.mock('@/composables/useSanitize', () => ({
  sanitizeHtml: (html) => html,
}))

vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({
    formatCurrency: (amount) => `$${amount}`,
  }),
}))

vi.mock('@ui', () => ({
  successToast: vi.fn(),
  errorNotification: vi.fn(),
}))

vi.mock('@/components/form-consumer.vue', () => ({
  default: { name: 'FormConsumer', template: '<div />' },
}))
vi.mock('@/components/form-helper/form-helper-provider.vue', () => ({
  default: { name: 'FormHelperProvider', template: '<div><slot /></div>' },
}))
vi.mock('@/components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: { name: 'FormRulesProvider', template: '<div><slot /></div>' },
}))
vi.mock('@/modules/ticket/components/link-asset-drawer.vue', () => ({
  default: { name: 'LinkAssetDrawer', template: '<div />' },
}))

vi.mock('@/constants', () => ({
  default: { SERVICE_CATALOG: 'service_catalog', ASSET: 'asset', CMDB: 'cmdb', REQUEST: 'request' },
}))

import { shallowMount, flushPromises } from '@vue/test-utils'
import { errorNotification } from '@ui'
import RequestService from '../request-service.vue'

describe('RequestService view', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetServiceCatalogApi.mockResolvedValue({
      id: 10,
      name: 'Test Service',
      image: '/img.png',
      serviceDescription: 'Desc',
    })
  })

  it('renders without errors', async () => {
    const wrapper = shallowMount(RequestService)
    await flushPromises()
    expect(wrapper.exists()).toBe(true)
  })

  it('calls getServiceCatalogApi on mount', async () => {
    shallowMount(RequestService)
    await flushPromises()
    expect(mockGetServiceCatalogApi).toHaveBeenCalled()
  })

  it('accepts withSubmit prop (default true)', () => {
    const wrapper = shallowMount(RequestService)
    expect(wrapper.props('withSubmit')).toBe(true)
  })

  it('accepts backLink prop', () => {
    const wrapper = shallowMount(RequestService, {
      props: { backLink: { name: 'service-catalog' } },
    })
    expect(wrapper.props('backLink')).toEqual({ name: 'service-catalog' })
  })

  it('initializes processing as false', () => {
    const wrapper = shallowMount(RequestService)
    expect(wrapper.vm.$.setupState.processing).toBe(false)
  })

  it('initializes loading as true', () => {
    const wrapper = shallowMount(RequestService)
    expect(wrapper.vm.$.setupState.loading).toBe(true)
  })

  it('sets service data after mount', async () => {
    const wrapper = shallowMount(RequestService)
    await flushPromises()
    expect(wrapper.vm.$.setupState.service.id).toBe(10)
  })

  it('sanitizedServiceDescription replaces newlines with br tags', async () => {
    mockGetServiceCatalogApi.mockResolvedValue({ id: 10, serviceDescription: 'Line1\nLine2' })
    const wrapper = shallowMount(RequestService)
    await flushPromises()
    expect(wrapper.vm.$.setupState.sanitizedServiceDescription).toContain('<br />')
  })

  it('handleLinkAssetSelectionChange updates selectedAssets', async () => {
    const wrapper = shallowMount(RequestService)
    await flushPromises()
    const items = [{ id: 1, model: 'asset' }]
    wrapper.vm.$.setupState.handleLinkAssetSelectionChange(items)
    expect(wrapper.vm.$.setupState.selectedAssets).toEqual(items)
  })

  it('handleLinkCiSelectionChange updates selectedCi', async () => {
    const wrapper = shallowMount(RequestService)
    await flushPromises()
    const items = [{ id: 2, model: 'ci' }]
    wrapper.vm.$.setupState.handleLinkCiSelectionChange(items)
    expect(wrapper.vm.$.setupState.selectedCi).toEqual(items)
  })

  it('navigates to 404 when service not found', async () => {
    mockGetServiceCatalogApi.mockRejectedValueOnce(new Error('Not found'))
    shallowMount(RequestService)
    await flushPromises()
    expect(mockReplace).toHaveBeenCalledWith({ name: '404' })
  })

  // The amount block's v-if reads auth.isPortalLogin, which is a Ref from
  // useAuthComputed() — templates do not auto-unwrap it, so the missing .value
  // made the technician clause dead (a Ref is always truthy). These lock in the
  // intended behaviour now that .value is applied.
  describe('service amount visibility', () => {
    afterEach(() => {
      authState.isPortalLogin.value = false
    })

    it('shows the amount to technicians when the service has a price', async () => {
      mockGetServiceCatalogApi.mockResolvedValue({ id: 10, amount: 250, currencyId: 1 })
      const wrapper = shallowMount(RequestService)
      await flushPromises()
      expect(wrapper.text()).toContain('$250')
    })

    it('hides the amount from technicians when the service is free', async () => {
      mockGetServiceCatalogApi.mockResolvedValue({ id: 10, amount: 0, currencyId: 1 })
      const wrapper = shallowMount(RequestService)
      await flushPromises()
      expect(wrapper.text()).not.toContain('$0')
    })

    it('shows the amount on the portal only when showInCustomerPortalAmount is set', async () => {
      authState.isPortalLogin.value = true
      mockGetServiceCatalogApi.mockResolvedValue({
        id: 10,
        amount: 250,
        currencyId: 1,
        showInCustomerPortalAmount: false,
      })
      const wrapper = shallowMount(RequestService)
      await flushPromises()
      expect(wrapper.text()).not.toContain('$250')
    })
  })

  // ─────────────────────────────────────────────────────────────────────────
  // Bug 47383 — the portal requester field defaults to the logged-in user's
  // NAME. With two requesters sharing a display name the server resolved that
  // name to the FIRST match, producing "This requester does not have permission
  // to request this service" (on-behalf-of enabled) and "You do not have
  // permission to Create Service Request On Behalf Of Other Requester"
  // (disabled). Fixed the same way support-portal-ticket-form.vue does it:
  //   A) push the canonical id through FormConsumer.handleRequesterSelected on
  //      mount — runs under either flag state, so it covers Scenario 1;
  //   B) pin the id on submit when on-behalf-of is off — Scenario 2.
  // B alone is not sufficient: it is skipped when the flag is enabled, which is
  // exactly the 865 failure. Verified live on a tenant with two
  // "Lisa Fernandes" — pre-fix POST returned 500 / code 865, post-fix 200.
  // ─────────────────────────────────────────────────────────────────────────
  describe('portal requester id resolution (Bug 47383)', () => {
    afterEach(() => {
      authState.isPortalLogin.value = false
      authState.loggedIn.value = true
      authState.user.value = { id: 1, name: 'Test User', email: 'test@test.com' }
      portalConfigState.allowRequesterToCreateRequestBehalfOfOtherRequester.value = false
    })

    const mountPortal = async () => {
      authState.isPortalLogin.value = true
      const wrapper = shallowMount(RequestService)
      await flushPromises()
      return wrapper
    }

    const submit = async (wrapper, requestData = {}) => {
      await wrapper.vm.$.setupState.handleFormSubmitted(requestData, {})
      return mockCreateServiceRequestApi.mock.calls[0][1]
    }

    // setSelfAsRequester is mechanism A's unit. Asserting through
    // handleFormConsumerMounted is unreliable here: flipping formConsumerLoaded
    // re-renders the view, which reassigns formRef to the shallowMount stub
    // before the nextTick callback fires. The wiring is covered by the
    // formConsumerLoaded assertion and end-to-end in e2e/task/47383.plan.md.
    const pushSelf = async (state) => {
      const handleRequesterSelected = vi.fn()
      state.formRef = { handleRequesterSelected }
      state.setSelfAsRequester(authState.user.value)
      await flushPromises()
      return handleRequesterSelected
    }

    it('handleFormConsumerMounted marks the consumer loaded', async () => {
      const wrapper = await mountPortal()
      const state = wrapper.vm.$.setupState
      state.handleFormConsumerMounted()
      await flushPromises()
      expect(state.formConsumerLoaded).toBe(true)
    })

    it('A: pushes the logged-in user through handleRequesterSelected', async () => {
      const wrapper = await mountPortal()
      const spy = await pushSelf(wrapper.vm.$.setupState)
      expect(spy).toHaveBeenCalledWith(authState.user.value, true)
    })

    it('A: pushes the id even when on-behalf-of is enabled (Scenario 1)', async () => {
      portalConfigState.allowRequesterToCreateRequestBehalfOfOtherRequester.value = true
      const wrapper = await mountPortal()
      const spy = await pushSelf(wrapper.vm.$.setupState)
      expect(spy).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }), true)
    })

    it('A: does not push a requester on the technician (non-portal) flow', async () => {
      const wrapper = shallowMount(RequestService)
      await flushPromises()
      const spy = await pushSelf(wrapper.vm.$.setupState)
      expect(spy).not.toHaveBeenCalled()
    })

    it('A: does not push a requester for guests who are not logged in', async () => {
      authState.loggedIn.value = false
      authState.isPortalLogin.value = true
      const wrapper = shallowMount(RequestService)
      await flushPromises()
      const spy = await pushSelf(wrapper.vm.$.setupState)
      expect(spy).not.toHaveBeenCalled()
    })

    it('B: pins the requester id on submit when on-behalf-of is disabled (Scenario 2)', async () => {
      const wrapper = await mountPortal()
      const payload = await submit(wrapper, { requester: 'Test User' })
      expect(payload.requesterId).toBe(1)
    })

    it('B: overrides an ambiguous name-resolved id when on-behalf-of is disabled', async () => {
      const wrapper = await mountPortal()
      const payload = await submit(wrapper, { requester: 'Test User', requesterId: 999 })
      expect(payload.requesterId).toBe(1)
    })

    it('B: keeps the form-supplied id when on-behalf-of is enabled', async () => {
      portalConfigState.allowRequesterToCreateRequestBehalfOfOtherRequester.value = true
      const wrapper = await mountPortal()
      const payload = await submit(wrapper, { requester: 'Other Person', requesterId: 77 })
      expect(payload.requesterId).toBe(77)
    })

    it('B: does not pin an id on the technician (non-portal) submit', async () => {
      const wrapper = shallowMount(RequestService)
      await flushPromises()
      const payload = await submit(wrapper, { requester: 'Someone Else' })
      expect(payload.requesterId).toBeUndefined()
    })

    it('B: does not pin an id for guests who are not logged in', async () => {
      authState.loggedIn.value = false
      authState.isPortalLogin.value = true
      const wrapper = shallowMount(RequestService)
      await flushPromises()
      const payload = await submit(wrapper, { requester: 'guest@example.com' })
      expect(payload.requesterId).toBeUndefined()
    })
  })

  describe('mandatory Link Assets / Link CIs (BugHunt #384)', () => {
    afterEach(() => {
      licenseState.availableModules.value = []
    })

    const mountWithLinking = async () => {
      licenseState.availableModules.value = ['asset', 'cmdb']
      mockGetServiceCatalogApi.mockResolvedValue({
        id: 10,
        allowRequesterToLinkMyAsset: true,
        allowRequesterToLinkMyCi: true,
      })
      const wrapper = shallowMount(RequestService)
      await flushPromises()
      return wrapper.vm.$.setupState
    }

    it('blocks submit when Link Assets is mandatory, visible and empty', async () => {
      const state = await mountWithLinking()
      await state.handleFormSubmitted({}, { linkAssetIds: { mandatory: true } })
      expect(errorNotification).toHaveBeenCalledTimes(1)
      expect(mockCreateServiceRequestApi).not.toHaveBeenCalled()
    })

    it('submits when Link Assets is mandatory but hidden by a form rule', async () => {
      const state = await mountWithLinking()
      await state.handleFormSubmitted({}, { linkAssetIds: { mandatory: true, hide: true } })
      expect(errorNotification).not.toHaveBeenCalled()
      expect(mockCreateServiceRequestApi).toHaveBeenCalledTimes(1)
    })

    it('submits when Link CIs is mandatory but hidden by a form rule', async () => {
      const state = await mountWithLinking()
      await state.handleFormSubmitted({}, { linkCiIds: { mandatory: true, hide: true } })
      expect(errorNotification).not.toHaveBeenCalled()
      expect(mockCreateServiceRequestApi).toHaveBeenCalledTimes(1)
    })

    it('does not throw when called without a rules state (service with no form fields)', async () => {
      const state = await mountWithLinking()
      await state.handleFormSubmitted({})
      expect(mockCreateServiceRequestApi).toHaveBeenCalledTimes(1)
    })
  })
})
