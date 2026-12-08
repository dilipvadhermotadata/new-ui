import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const { ctl, fc } = await vi.hoisted(async () => {
  const { ref, reactive, defineComponent, h } = await import('vue')
  const ctl = {
    route: { params: { id: '10' }, query: {} },
    router: { push: vi.fn(), replace: vi.fn() },
    auth: {
      loggedIn: ref(true),
      isPortalLogin: ref(true),
      user: ref({ id: 1, name: 'Me' }),
    },
    cfg: {
      allowGuestToRequestForService: ref(false),
      allowRequesterToCreateRequestBehalfOfOtherRequester: ref(false),
    },
    modules: ref(['asset', 'cmdb']),
    prefs: { tenantPrefrences: reactive({}) },
    rulesState: reactive({}),
    formRef: { handleRequesterSelected: vi.fn(), submit: vi.fn() },
    portalRequester: true,
    fetchTechnicians: vi.fn(),
    errorNotification: vi.fn(),
    successToast: vi.fn(),
  }
  const fc = defineComponent({
    name: 'FormConsumer',
    props: ['formFields', 'serviceCatalogFieldMapping', 'externalData'],
    emits: [
      'requesterSelected',
      'requesterIdSelected',
      'change',
      'submit',
      'form-consumer-mounted',
    ],
    setup(_, { slots, expose }) {
      expose(ctl.formRef)
      return () => h('div', [slots['additional-fields']?.({ fieldRulesState: ctl.rulesState })])
    },
  })
  return { ctl, fc }
})

vi.mock('vue-router', () => ({
  useRouter: () => ctl.router,
  useRoute: () => ctl.route,
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/state/auth/helpers', () => ({ useAuthComputed: () => ctl.auth }))
vi.mock('@/state/preference', () => ({ usePreferenceComputed: () => ctl.prefs }))
vi.mock('@/state/support-portal-config', () => ({
  useSupportPortalConfigComputed: () => ctl.cfg,
}))
vi.mock('@/state/license', () => ({
  useLicenseComputed: () => ({ availableModules: ctl.modules }),
}))
vi.mock('@/state/technician/helpers', () => ({
  useTechnicianMethods: () => ({ fetchTechnicians: ctl.fetchTechnicians }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({
    getModuleRoute: (m, r, o) => (m ? { name: `${m}.${r}`, ...o } : { name: 'home' }),
  }),
}))
vi.mock('../../service-catalog-api', () => ({
  getServiceCatalogApi: vi.fn(),
  createServiceRequestApi: vi.fn(),
}))
vi.mock('@/modules/form/form-api', () => ({ getFormApi: vi.fn() }))
vi.mock('@/state/field-mapping/api', () => ({ getFieldMappingApi: vi.fn() }))
vi.mock('@/data/form', () => ({
  nestFields: (f) => f,
  flattenFields: (f) => f || [],
}))
vi.mock('@/modules/support-portal/helpers/field-access', () => ({
  getFieldByRequesterAccess: (fields) => fields,
}))
vi.mock('@/modules/asset/asset-api', () => ({ getAssetCiByLogonEmailApi: vi.fn() }))
vi.mock('../../utils/requester-field-data', () => ({
  requesterField: () => ({
    id: 5,
    paramName: 'requesterId',
    inputType: 'requesterid',
    get useOnPortal() {
      return ctl.portalRequester
    },
  }),
  requesterEmailField: () => ({
    id: 5,
    paramName: 'requester',
    inputType: 'requester',
    title: 'Requester',
    get useOnPortal() {
      return ctl.portalRequester
    },
  }),
}))
vi.mock('@/composables/useSanitize', () => ({ sanitizeHtml: (h) => h }))
vi.mock('@/composables/useCurrencyFormatter', () => ({
  useCurrencyFormatter: () => ({ formatCurrency: (a, c, f) => `${f}:${a}` }),
}))
vi.mock('@ui', () => ({
  successToast: (...a) => ctl.successToast(...a),
  errorNotification: (...a) => ctl.errorNotification(...a),
}))
vi.mock('@/components/form-consumer.vue', () => ({ default: fc }))
vi.mock('@/components/form-helper/form-helper-provider.vue', () => ({
  default: { name: 'FormHelperProvider', template: '<div><slot /></div>' },
}))
vi.mock('@/components/providers/form-rules-provider/form-rules-provider.vue', () => ({
  default: { name: 'FormRulesProvider', template: '<div><slot /></div>' },
}))
vi.mock('@/modules/ticket/components/link-asset-drawer.vue', () => ({
  default: {
    name: 'LinkAssetDrawer',
    props: [
      'moduleName',
      'defaultSelectedAssets',
      'emailOrLogon',
      'isDisabled',
      'serviceCatalogId',
    ],
    emits: ['change'],
    template: '<div />',
  },
}))
vi.mock('@/constants', () => ({
  default: { SERVICE_CATALOG: 'service_catalog', ASSET: 'asset', CMDB: 'cmdb', REQUEST: 'request' },
}))

import RequestService from '../request-service.vue'
import { getServiceCatalogApi, createServiceRequestApi } from '../../service-catalog-api'
import { getFormApi } from '@/modules/form/form-api'
import { getFieldMappingApi } from '@/state/field-mapping/api'
import { getAssetCiByLogonEmailApi } from '@/modules/asset/asset-api'

const wrappers = []
const mountView = async (props = {}) => {
  const w = mount(RequestService, { props })
  wrappers.push(w)
  await flushPromises()
  return w
}
const consumer = (w) => w.findComponent({ name: 'FormConsumer' })
const drawer = (w, mod) =>
  w.findAllComponents({ name: 'LinkAssetDrawer' }).find((d) => d.props('moduleName') === mod)
const fieldNames = (w) =>
  consumer(w)
    .props('formFields')
    .map((f) => f.paramName || f.title)
const select = async (w, requester, evt = 'requesterSelected') => {
  consumer(w).vm.$emit(evt, requester)
  await flushPromises()
}

const baseService = {
  id: 10,
  name: 'Laptop',
  image: '/i.png',
  serviceDescription: 'a\nb',
  allowRequesterToLinkMyAsset: true,
  allowRequesterToLinkMyCi: true,
}

describe('RequestService behaviour', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    ctl.route.params = { id: '10' }
    ctl.auth.loggedIn.value = true
    ctl.auth.isPortalLogin.value = true
    ctl.auth.user.value = { id: 1, name: 'Me' }
    ctl.cfg.allowGuestToRequestForService.value = false
    ctl.cfg.allowRequesterToCreateRequestBehalfOfOtherRequester.value = false
    ctl.modules.value = ['asset', 'cmdb']
    Object.keys(ctl.prefs.tenantPrefrences).forEach((k) => delete ctl.prefs.tenantPrefrences[k])
    Object.keys(ctl.rulesState).forEach((k) => delete ctl.rulesState[k])
    ctl.portalRequester = true
    getServiceCatalogApi.mockResolvedValue({ ...baseService })
    getFormApi.mockResolvedValue({ id: 3, fields: [] })
    getFieldMappingApi.mockResolvedValue({ mapping: ['m'] })
    getAssetCiByLogonEmailApi.mockResolvedValue({ items: [{ id: 7, model: 'm' }] })
    createServiceRequestApi.mockResolvedValue({ id: 55, requesterId: 1, name: 'REQ' })
    ctl.fetchTechnicians.mockResolvedValue([])
  })

  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
  })

  describe('requesterSelectedFn auto-linking', () => {
    const requester = { id: 1, email: 'me@x.com', userLogOnName: 'me' }

    it.each([
      ['portal', true, 'asset', 'autoLinkRequesterAsset', true],
      ['portal', true, 'asset', 'autoLinkRequesterAsset', false],
      ['portal', true, 'cmdb', 'autoLinkRequesterCi', true],
      ['portal', true, 'cmdb', 'autoLinkRequesterCi', false],
      ['technician', false, 'asset', 'autoLinkRequesterAsset', true],
      ['technician', false, 'cmdb', 'autoLinkRequesterCi', true],
    ])('%s / %s / %s / %s=%s', async (_n, portal, mod, flag, on) => {
      ctl.auth.isPortalLogin.value = portal
      getServiceCatalogApi.mockResolvedValue({ ...baseService, [flag]: on })
      const w = await mountView()
      await select(w, requester)
      drawer(w, mod).vm.$emit('change', [{ id: 99, model: 'old' }])
      getAssetCiByLogonEmailApi.mockClear()
      await select(w, requester)
      const shouldLink = portal && on
      if (shouldLink) {
        expect(getAssetCiByLogonEmailApi).toHaveBeenCalledWith(mod, 'me@x.com', {
          serviceCatalogId: 10,
        })
        expect(drawer(w, mod).props('defaultSelectedAssets')).toEqual([{ id: 7, model: 'm' }])
      } else {
        expect(getAssetCiByLogonEmailApi).not.toHaveBeenCalled()
        expect(drawer(w, mod).props('defaultSelectedAssets')).toEqual([])
      }
      expect(drawer(w, mod).props('emailOrLogon')).toBe('me@x.com')
    })

    it('uses the id-selected event and falls back to the logon name', async () => {
      getServiceCatalogApi.mockResolvedValue({ ...baseService, autoLinkRequesterAsset: true })
      const w = await mountView()
      await select(w, { id: 1, userLogOnName: 'jdoe' }, 'requesterIdSelected')
      expect(getAssetCiByLogonEmailApi).toHaveBeenCalledWith('asset', 'jdoe', {
        serviceCatalogId: 10,
      })
    })

    it('clears the requester, the drawers and both selections when none is chosen', async () => {
      const w = await mountView()
      await select(w, requester)
      expect(drawer(w, 'asset')).toBeDefined()
      await select(w, {})
      expect(drawer(w, 'asset')).toBeUndefined()
      expect(drawer(w, 'cmdb')).toBeUndefined()
    })
  })

  describe('link drawers', () => {
    it.each([
      ['portal: nobody picked yet', true, {}, undefined, false, false],
      ['portal: own request', true, {}, { id: 1 }, true, true],
      ['portal: other requester blocked', true, {}, { id: 2 }, false, false],
      [
        'portal: other requester allowed',
        true,
        { allowToLinkOthersAsset: true, allowToLinkOthersCi: true },
        { id: 2 },
        true,
        true,
      ],
      [
        'portal: item disallows linking',
        true,
        { allowRequesterToLinkMyAsset: false, allowRequesterToLinkMyCi: false },
        { id: 1 },
        false,
        false,
      ],
      ['technician needs no requester', false, {}, undefined, true, true],
      [
        'technician follows the item flags',
        false,
        { allowRequesterToLinkMyAsset: false, allowRequesterToLinkMyCi: true },
        undefined,
        false,
        true,
      ],
    ])('%s', async (_n, portal, service, requester, asset, ci) => {
      ctl.auth.isPortalLogin.value = portal
      getServiceCatalogApi.mockResolvedValue({ ...baseService, ...service })
      const w = await mountView()
      if (requester) await select(w, requester)
      expect(!!drawer(w, 'asset')).toBe(asset)
      expect(!!drawer(w, 'cmdb')).toBe(ci)
    })

    it('hides a drawer without its licence module', async () => {
      ctl.modules.value = ['cmdb']
      const w = await mountView()
      await select(w, { id: 1 })
      expect(drawer(w, 'asset')).toBeUndefined()
      expect(drawer(w, 'cmdb')).toBeDefined()
      ctl.modules.value = ['asset']
      await flushPromises()
      expect(drawer(w, 'cmdb')).toBeUndefined()
    })

    it.each([
      ['linkAssetIds', 'asset'],
      ['linkCiIds', 'cmdb'],
    ])('a form rule hiding %s removes the %s drawer only', async (rule, mod) => {
      ctl.rulesState[rule] = { hide: true }
      const w = await mountView()
      await select(w, { id: 1 })
      expect(drawer(w, mod)).toBeUndefined()
      expect(drawer(w, mod === 'asset' ? 'cmdb' : 'asset')).toBeDefined()
    })

    it.each([
      ['linkAssetIds', 'asset'],
      ['linkCiIds', 'cmdb'],
    ])('a form rule disabling %s disables the %s drawer', async (rule, mod) => {
      ctl.rulesState[rule] = { disable: true }
      const w = await mountView()
      await select(w, { id: 1 })
      expect(drawer(w, mod).props('isDisabled')).toBe(true)
      expect(drawer(w, mod).props('serviceCatalogId')).toBe(10)
    })

    it('emits change with asset and CI ids merged into the request', async () => {
      const w = await mountView()
      await select(w, { id: 1 })
      drawer(w, 'asset').vm.$emit('change', [{ id: 1, model: 'a' }])
      drawer(w, 'cmdb').vm.$emit('change', [{ id: 2, model: 'b' }])
      expect(w.emitted('change')).toEqual([[{ linkAssetIds: ['1:a'] }], [{ linkCiIds: ['2:b'] }]])
    })
  })

  describe('self as requester', () => {
    const mounted = async (w) => {
      consumer(w).vm.$emit('form-consumer-mounted')
      await flushPromises()
    }

    it('pushes the signed-in user into the form for a portal user', async () => {
      const w = await mountView()
      await mounted(w)
      expect(ctl.formRef.handleRequesterSelected).toHaveBeenCalledWith({ id: 1, name: 'Me' }, true)
    })

    it.each([
      ['technician', { portal: false, loggedIn: true, user: { id: 1 } }],
      ['guest', { portal: true, loggedIn: false, user: { id: 1 } }],
      ['user without id', { portal: true, loggedIn: true, user: { name: 'x' } }],
      ['no user', { portal: true, loggedIn: true, user: null }],
    ])('does nothing for %s', async (_n, s) => {
      ctl.auth.isPortalLogin.value = s.portal
      ctl.auth.loggedIn.value = s.loggedIn
      ctl.auth.user.value = s.user
      const w = await mountView()
      await mounted(w)
      expect(ctl.formRef.handleRequesterSelected).not.toHaveBeenCalled()
    })

    it('re-pins when the user changes after the form is up, but not before', async () => {
      const w = await mountView()
      ctl.auth.user.value = { id: 3, name: 'Early' }
      await flushPromises()
      expect(ctl.formRef.handleRequesterSelected).not.toHaveBeenCalled()
      await mounted(w)
      ctl.formRef.handleRequesterSelected.mockClear()
      ctl.auth.user.value = { id: 4, name: 'Late' }
      await flushPromises()
      expect(ctl.formRef.handleRequesterSelected).toHaveBeenCalledWith(
        { id: 4, name: 'Late' },
        true
      )
    })
  })

  describe('loading', () => {
    it('loads the item by the route id and the form with the portal flag', async () => {
      await mountView()
      expect(getServiceCatalogApi).toHaveBeenCalledWith('10', undefined, true)
      expect(getFormApi).toHaveBeenCalledWith('service_catalog', 10, undefined, true)
      expect(getFieldMappingApi).toHaveBeenCalledWith('service_catalog', { destinationFormId: 3 })
    })

    it('prefers the serviceId prop and does not redirect on failure', async () => {
      getServiceCatalogApi.mockRejectedValue(new Error('x'))
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
      await mountView({ serviceId: 77 })
      expect(getServiceCatalogApi).toHaveBeenCalledWith(77, undefined, true)
      expect(ctl.router.replace).not.toHaveBeenCalled()
      spy.mockRestore()
    })

    it('redirects to 404 when a route based load fails', async () => {
      getServiceCatalogApi.mockRejectedValue(new Error('x'))
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
      await mountView()
      expect(ctl.router.replace).toHaveBeenCalledWith({ name: '404' })
      spy.mockRestore()
    })

    it('stops quietly without any service id', async () => {
      ctl.route.params = {}
      const spy = vi.spyOn(console, 'error').mockImplementation(() => {})
      await mountView()
      expect(getServiceCatalogApi).not.toHaveBeenCalled()
      expect(ctl.router.replace).not.toHaveBeenCalled()
      spy.mockRestore()
    })

    it('guests skip the field mapping and no longer fetch technicians for a technician-like field', async () => {
      ctl.auth.loggedIn.value = false
      getFormApi.mockResolvedValue({
        id: 3,
        fields: [{ id: 9, fieldReferenceType: 'technician', useOnPortal: true, attributes: {} }],
      })
      await mountView()
      expect(getFieldMappingApi).not.toHaveBeenCalled()
      expect(ctl.fetchTechnicians).not.toHaveBeenCalled()
    })

    it('guests with no technician-like field fetch nothing', async () => {
      ctl.auth.loggedIn.value = false
      await mountView()
      expect(ctl.fetchTechnicians).not.toHaveBeenCalled()
    })

    it('shows the amount to technicians only when positive and to portal users by flag', async () => {
      ctl.auth.isPortalLogin.value = false
      getServiceCatalogApi.mockResolvedValue({ ...baseService, amount: 5, currencyId: 1 })
      const tech = await mountView()
      expect(tech.text()).toContain('code:5')
      ctl.auth.isPortalLogin.value = true
      getServiceCatalogApi.mockResolvedValue({ ...baseService, amount: 5 })
      const portal = await mountView()
      expect(portal.text()).not.toContain('code:5')
      getServiceCatalogApi.mockResolvedValue({
        ...baseService,
        amount: 5,
        showInCustomerPortalAmount: true,
      })
      const shown = await mountView()
      expect(shown.text()).toContain('code:5')
    })
  })

  describe('form fields', () => {
    it('gives technicians the email requester field plus the custom fields', async () => {
      ctl.auth.isPortalLogin.value = false
      getFormApi.mockResolvedValue({ id: 3, fields: [{ paramName: 'custom', inputType: 'text' }] })
      const w = await mountView()
      expect(fieldNames(w)).toEqual(['requester', 'custom'])
      expect(consumer(w).props('formFields')[0].requesterCanEdit).toBe(true)
    })

    it('portal users get only portal-editable fields', async () => {
      getFormApi.mockResolvedValue({
        id: 3,
        fields: [
          { paramName: 'editable', requesterCanEdit: true },
          { paramName: 'managed', useOnPortal: true, attributes: { systemManagedField: true } },
          { paramName: 'hidden', requesterCanEdit: false, useOnPortal: true, attributes: {} },
          { paramName: 'lbl', type: 'label' },
        ],
      })
      const w = await mountView()
      expect(fieldNames(w)).toEqual(['requesterId', 'managed'])
    })

    it('portal fields marked useOnPortal survive', async () => {
      getFormApi.mockResolvedValue({
        id: 3,
        fields: [{ paramName: 'editable', requesterCanEdit: true, useOnPortal: true }],
      })
      const w = await mountView()
      expect(fieldNames(w)).toEqual(['requesterId', 'editable'])
    })

    it('guest sees the email requester field relabelled', async () => {
      ctl.auth.loggedIn.value = false
      const w = await mountView()
      expect(consumer(w).props('formFields')[0].title).toBe('requester_email_field')
    })

    it('logged-in portal user may use the email field when guests may request', async () => {
      ctl.cfg.allowGuestToRequestForService.value = true
      const w = await mountView()
      const f = consumer(w).props('formFields')[0]
      expect(f.paramName).toBe('requester')
      expect(f.attributes.disabled).toBe(true)
      expect(f.defaultValue).toBe('Me')
    })

    it('delegating enables the portal requester field', async () => {
      ctl.cfg.allowRequesterToCreateRequestBehalfOfOtherRequester.value = true
      const w = await mountView()
      const f = consumer(w).props('formFields')[0]
      expect(f.attributes.disabled).toBe(false)
      expect(f.requesterCanEdit).toBe(true)
      expect(f.defaultValue).toBe(1)
    })

    it('drops priority fields (also inside sections) when the matrix is enabled', async () => {
      ctl.auth.isPortalLogin.value = false
      ctl.prefs.tenantPrefrences.EnablePriorityMatrix = { value: true }
      getFormApi.mockResolvedValue({
        id: 3,
        fields: [
          { paramName: 'prio', inputType: 'priority' },
          { paramName: 'keep', inputType: 'text' },
          {
            paramName: 'sec',
            type: 'section',
            fields: [
              { paramName: 'p2', inputType: 'priority' },
              { paramName: 'k2', inputType: 'text' },
            ],
          },
        ],
      })
      const w = await mountView()
      expect(fieldNames(w)).toEqual(['requester', 'keep', 'sec'])
      const sec = consumer(w)
        .props('formFields')
        .find((f) => f.paramName === 'sec')
      expect(sec.fields.map((f) => f.paramName)).toEqual(['k2'])
    })
  })

  describe('submitting', () => {
    const submit = async (w, data = { subject: 's' }, rules = {}) => {
      consumer(w).vm.$emit('submit', data, rules)
      await flushPromises()
    }

    it('the submit button runs the form submit', async () => {
      const w = await mountView()
      await w.find('#submit-request').trigger('click')
      expect(ctl.formRef.submit).toHaveBeenCalled()
    })

    it('with no form fields the button submits an empty request directly', async () => {
      ctl.portalRequester = false
      const w = await mountView()
      expect(consumer(w).exists()).toBe(false)
      await w.find('#submit-request').trigger('click')
      await flushPromises()
      expect(createServiceRequestApi).toHaveBeenCalledWith(
        10,
        expect.objectContaining({ description: '', requesterId: 1 }),
        true
      )
    })

    it('hides the submit controls when the parent owns submit', async () => {
      const w = await mountView({ withSubmit: false })
      expect(w.find('#submit-request').exists()).toBe(false)
    })

    it('sends link ids, pins the requester and defaults the description', async () => {
      const w = await mountView()
      await select(w, { id: 1 })
      drawer(w, 'asset').vm.$emit('change', [{ id: 1, model: 'a' }])
      drawer(w, 'cmdb').vm.$emit('change', [{ id: 2, model: 'b' }])
      await submit(w)
      expect(createServiceRequestApi).toHaveBeenCalledWith(
        10,
        {
          subject: 's',
          requesterId: 1,
          linkAssetIds: ['1:a'],
          linkCiIds: ['2:b'],
          description: '',
        },
        true
      )
    })

    it('does not pin the requester for technicians or delegating portal users', async () => {
      ctl.auth.isPortalLogin.value = false
      const w = await mountView()
      await submit(w)
      expect(createServiceRequestApi.mock.calls[0][1]).not.toHaveProperty('requesterId')
      expect(createServiceRequestApi.mock.calls[0][2]).toBe(false)
    })

    it('keeps a typed description and otherwise uses the description field default', async () => {
      ctl.auth.isPortalLogin.value = false
      getFormApi.mockResolvedValue({
        id: 3,
        fields: [{ paramName: 'description', inputType: 'description', defaultValue: 'DEF' }],
      })
      const w = await mountView()
      await submit(w, { description: 'typed' })
      await submit(w, {})
      expect(createServiceRequestApi.mock.calls[0][1].description).toBe('typed')
      expect(createServiceRequestApi.mock.calls[1][1].description).toBe('DEF')
    })

    it.each([
      ['asset', 'linkAssetIds', 'link_assets'],
      ['cmdb', 'linkCiIds', 'link_cis'],
    ])('blocks when %s linking is mandatory and empty', async (_m, rule) => {
      const w = await mountView()
      await select(w, { id: 1 })
      await submit(w, {}, { [rule]: { mandatory: true } })
      expect(ctl.errorNotification).toHaveBeenCalledWith({
        duration: 5,
        message: 'Error',
        description: 'veevalidaion_messages.required',
      })
      expect(createServiceRequestApi).not.toHaveBeenCalled()
    })

    it('mandatory linking passes once something is selected', async () => {
      const w = await mountView()
      await select(w, { id: 1 })
      drawer(w, 'asset').vm.$emit('change', [{ id: 1, model: 'a' }])
      await submit(w, {}, { linkAssetIds: { mandatory: true } })
      expect(createServiceRequestApi).toHaveBeenCalled()
    })

    it('opens the created ticket for the requester', async () => {
      await submit(await mountView())
      expect(ctl.router.push).toHaveBeenCalledWith({
        name: 'ticket.view',
        params: { id: 55, ticketType: 'request' },
      })
    })

    it('uses the createdLink prop when given', async () => {
      const createdLink = vi.fn(() => ({ name: 'custom' }))
      await submit(await mountView({ createdLink }))
      expect(createdLink).toHaveBeenCalledWith(55)
      expect(ctl.router.push).toHaveBeenCalledWith({ name: 'custom' })
    })

    it.each([
      ['technician created for someone else', false, 'ticket.view'],
      ['portal user created for someone else', true, 'support-portal.my-requests'],
    ])('%s', async (_n, portal, name) => {
      ctl.auth.isPortalLogin.value = portal
      createServiceRequestApi.mockResolvedValue({ id: 55, requesterId: 99 })
      await submit(await mountView())
      expect(ctl.router.push.mock.calls[0][0].name).toBe(name)
    })

    it('guests go home with a success toast', async () => {
      ctl.auth.loggedIn.value = false
      createServiceRequestApi.mockResolvedValue({ id: 55, name: 'REQ' })
      await submit(await mountView())
      expect(ctl.router.push).toHaveBeenCalledWith({ name: 'home' })
      expect(ctl.successToast).toHaveBeenCalled()
    })
  })
})
