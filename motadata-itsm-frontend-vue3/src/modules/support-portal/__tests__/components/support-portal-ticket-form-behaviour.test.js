import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { mount, flushPromises } from '@vue/test-utils'

const { ctl, fc } = await vi.hoisted(async () => {
  const { reactive, defineComponent, h } = await import('vue')
  const ctl = {
    auth: reactive({ loggedIn: true, user: { id: 1, name: 'Me' } }),
    cfg: reactive({}),
    form: { portal: [], editable: [], throws: false, fetch: null },
    mapping: reactive({ value: { mapping: [] } }),
    license: reactive({ availableModules: ['asset', 'cmdb'] }),
    prefs: reactive({ tenantPreferences: {} }),
    rulesState: reactive({}),
    router: { push: vi.fn() },
    formRef: { handleRequesterSelected: vi.fn(), handleFieldBlur: vi.fn(), submit: vi.fn() },
    fetchConfigs: vi.fn(),
    fetchTechnicians: vi.fn(),
    fetchMapping: vi.fn(),
    notify: vi.fn(),
  }
  const fc = defineComponent({
    name: 'FormConsumer',
    props: ['formFields', 'allowFieldMapping'],
    emits: [
      'change',
      'subject-blur',
      'description-blur',
      'reset-form',
      'requester-details',
      'requesterSelected',
      'form-consumer-mounted',
      'submit',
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
  useRoute: () => ({ path: '/portal/new' }),
}))
vi.mock('@/state/license/licenseStore', () => ({ useLicenseStore: () => ctl.license }))
vi.mock('@/state/form/formStore', () => ({
  useFormStore: () => ({
    isLoading: () => false,
    getPortalFields: () => ctl.form.portal,
    getPortalEditableFields: () => {
      if (ctl.form.throws) throw new Error('no form')
      return ctl.form.editable
    },
    fetch: (...a) => ctl.form.fetch(...a),
  }),
}))
vi.mock('@/state/preference/preferenceStore', () => ({
  usePreferenceStore: () => ({ preferences: ctl.prefs }),
}))
vi.mock('@/state/support-portal-config/supportPortalConfigStore', () => ({
  useSupportPortalConfigStore: () => {
    ctl.cfg.fetchConfigs = ctl.fetchConfigs
    return ctl.cfg
  },
}))
vi.mock('@/state/auth/authStore', () => ({ useAuthStore: () => ctl.auth }))
vi.mock('@/state/field-mapping/fieldMappingStore', () => ({
  useFieldMappingStore: () => ({
    get requestFieldMapping() {
      return ctl.mapping.value
    },
    requestFieldMappingFetch: ctl.fetchMapping,
  }),
}))
vi.mock('@/state/technician/technicianStore', () => ({
  useTechnicianStore: () => ({ fetchTechnicians: ctl.fetchTechnicians }),
}))
vi.mock('@/state/modulesStore', () => ({
  useModulesStore: () => ({ getModuleRoute: (m, n, o) => ({ name: `${m}.${n}`, ...o }) }),
}))
vi.mock('@/composables/useI18n', () => ({ useI18n: () => ({ t: (k) => k, tc: (k) => k }) }))
vi.mock('@/composables/useNotifications', () => ({
  useNotifications: () => ({ errorNotification: ctl.notify }),
}))
vi.mock('../../helpers/field-access', () => ({
  getFieldByRequesterAccess: vi.fn((fields) => fields),
}))
vi.mock('@/data/form', () => ({
  nestFields: (f) => f,
  flattenFields: (fields) =>
    (fields || []).reduce((acc, f) => acc.concat({ ...f }, f.fields || []), []),
  filterFieldsByTitle: (fields) => fields,
  countLeafFields: (fields) =>
    (fields || []).reduce((n, f) => n + (f.type === 'section' ? f.fields.length : 1), 0),
}))
vi.mock('@/modules/users/users-api', () => ({ getGlobalUserApi: vi.fn() }))
vi.mock('@/modules/asset/asset-api', () => ({ getAssetCiByLogonEmailApi: vi.fn() }))
vi.mock('@/components/form-helper/form-helper-provider.vue', () => ({
  default: { name: 'FormHelperProvider', template: '<div><slot /></div>' },
}))
vi.mock('@/components/captcha/captcha.vue', () => ({
  default: {
    name: 'Captcha',
    props: ['modelValue'],
    emits: ['update:modelValue', 'isOfflineCaptcha'],
    methods: { validate: () => true },
    template: '<div class="captcha" />',
  },
}))
vi.mock('@/components/form-consumer.vue', () => ({ default: fc }))
vi.mock('@/modules/ticket/components/link-asset-drawer.vue', () => ({
  default: {
    name: 'LinkAssetDrawer',
    props: ['defaultSelectedAssets', 'moduleName', 'emailOrLogon', 'isDisabled'],
    emits: ['change'],
    template: '<div />',
  },
}))

import Form from '../../components/support-portal-ticket-form.vue'
import { getGlobalUserApi } from '@/modules/users/users-api'
import { getAssetCiByLogonEmailApi } from '@/modules/asset/asset-api'

const wrappers = []
const mountForm = async (props = {}) => {
  const w = mount(Form, {
    props: { withSubmit: true, ...props },
    global: {
      stubs: {
        FlotoContentLoader: { template: '<div><slot /></div>' },
        MCol: { template: '<div><slot /></div>' },
      },
    },
  })
  wrappers.push(w)
  await flushPromises()
  return w
}
const consumer = (w) => w.findComponent({ name: 'FormConsumer' })
const drawer = (w, mod) =>
  w.findAllComponents({ name: 'LinkAssetDrawer' }).find((d) => d.props('moduleName') === mod)
const titles = (w) => consumer(w).props('formFields')

const requesterField = {
  id: 1,
  paramName: 'requester',
  isSystemField: true,
  inputType: 'requester',
  title: 'Requester',
}

describe('SupportPortalTicketForm behaviour', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    vi.clearAllMocks()
    ctl.auth.loggedIn = true
    ctl.auth.user = { id: 1, name: 'Me' }
    Object.keys(ctl.cfg).forEach((k) => delete ctl.cfg[k])
    Object.assign(ctl.cfg, {
      allowGuestToCreateIncident: false,
      allowToLinkAsset: true,
      allowToLinkOthersAsset: false,
      allowToLinkCi: true,
      allowToLinkOthersCi: false,
      autoLinkRequesterAsset: false,
      autoLinkRequesterCi: false,
      allowRequesterToCreateIncidentBehalfOfOtherRequester: false,
    })
    ctl.form.portal = []
    ctl.form.editable = []
    ctl.form.throws = false
    ctl.form.fetch = vi.fn().mockResolvedValue()
    ctl.mapping.value = { mapping: [] }
    ctl.license.availableModules = ['asset', 'cmdb']
    ctl.prefs.tenantPreferences = {}
    Object.keys(ctl.rulesState).forEach((k) => delete ctl.rulesState[k])
    ctl.fetchConfigs.mockResolvedValue()
    ctl.fetchMapping.mockResolvedValue()
    ctl.fetchTechnicians.mockResolvedValue()
    getGlobalUserApi.mockResolvedValue({ name: 'Boss' })
    getAssetCiByLogonEmailApi.mockResolvedValue({ items: [] })
  })

  afterEach(() => {
    wrappers.splice(0).forEach((w) => w.unmount())
    vi.useRealTimers()
  })

  describe('request field mapping prefill', () => {
    const fields = [
      { id: 10, paramName: 'priority', isSystemField: true, inputType: 'priority', title: 'P' },
      { id: 20, paramName: 'subject', isSystemField: true, inputType: 'text', title: 'S' },
      { id: 30, isSystemField: false, inputType: 'text', title: 'Custom' },
      { id: 31, isSystemField: false, inputType: 'text', title: 'Untouched' },
    ]
    const byTitle = (w, title) => titles(w).find((f) => f.title === title)

    it('maps system keys, numeric keys and the manager name into default values', async () => {
      ctl.auth.user = {
        id: 1,
        name: 'Me',
        managerId: 77,
        department: 'IT',
        fieldValueDetails: { 5: 'from-custom' },
      }
      ctl.form.editable = fields
      ctl.mapping.value = {
        mapping: [
          { key: 'department', value: 'priority' },
          { key: '5', value: '30' },
          { key: 'managerId', value: 'subject' },
          { key: 'department', value: 'unknownField' },
        ],
      }
      const w = await mountForm()
      expect(getGlobalUserApi).toHaveBeenCalledWith(77, { archived: true })
      expect(byTitle(w, 'P').defaultValue).toBe('IT')
      expect(byTitle(w, 'Custom').defaultValue).toBe('from-custom')
      expect(byTitle(w, 'S').defaultValue).toBe('Boss')
      expect(byTitle(w, 'Untouched').defaultValue).toBeUndefined()
    })

    it('tells the form about the requester and the mapped custom values after a short delay', async () => {
      ctl.auth.user = { id: 1, name: 'Me', managerId: 77, fieldValueDetails: { 5: 'v' } }
      ctl.form.editable = fields
      ctl.mapping.value = { mapping: [{ key: '5', value: '30' }] }
      await mountForm()
      vi.advanceTimersByTime(200)
      expect(ctl.formRef.handleRequesterSelected).toHaveBeenCalledWith(
        expect.objectContaining({ id: 1 }),
        true
      )
      expect(ctl.formRef.handleFieldBlur).toHaveBeenCalledWith(expect.objectContaining({ 30: 'v' }))
    })

    it('does not blur the form when every mapped value is empty', async () => {
      ctl.form.editable = fields
      ctl.mapping.value = { mapping: [{ key: 'nothing', value: 'priority' }] }
      await mountForm()
      vi.advanceTimersByTime(200)
      expect(ctl.formRef.handleFieldBlur).not.toHaveBeenCalled()
    })

    it('skips the manager lookup when the user has no manager', async () => {
      ctl.form.editable = fields
      await mountForm()
      vi.advanceTimersByTime(200)
      expect(getGlobalUserApi).not.toHaveBeenCalled()
      expect(ctl.formRef.handleRequesterSelected).toHaveBeenCalled()
    })

    it('leaves fields untouched when the mapping targets none of them', async () => {
      ctl.form.editable = fields
      ctl.mapping.value = { mapping: [{ key: 'name', value: 'gone' }] }
      const w = await mountForm()
      expect(byTitle(w, 'P').defaultValue).toBeUndefined()
    })
  })

  describe('guest requester relabel', () => {
    const sectioned = [
      requesterField,
      {
        type: 'section',
        title: 'Sec',
        fields: [
          { ...requesterField, id: 2 },
          { id: 3, title: 'Plain', inputType: 'text' },
        ],
      },
      { id: 4, title: 'Other', inputType: 'text' },
    ]

    it.each([
      [false, true, true],
      [false, false, false],
      [true, true, false],
      [true, false, false],
    ])('loggedIn=%s allowGuest=%s -> relabelled=%s', async (loggedIn, allowGuest, relabelled) => {
      ctl.auth.loggedIn = loggedIn
      ctl.cfg.allowGuestToCreateIncident = allowGuest
      ctl.form.editable = sectioned
      const w = await mountForm()
      const top = titles(w).find((f) => f.id === 1)
      const nested = titles(w).find((f) => f.type === 'section').fields
      const label = relabelled ? 'requester_email_field' : 'Requester'
      expect(top.title).toBe(label)
      expect(nested.find((f) => f.id === 2).title).toBe(label)
      expect(nested.find((f) => f.id === 3).title).toBe('Plain')
      expect(titles(w).find((f) => f.id === 4).title).toBe('Other')
    })
  })

  describe('field filtering', () => {
    const all = [
      requesterField,
      { id: 2, paramName: 'x', inputType: 'api', title: 'Api' },
      { id: 3, paramName: 't', inputType: 'template', title: 'Tpl' },
      { id: 4, paramName: 'tm', inputType: 'transition_model', title: 'Trans' },
      { id: 5, paramName: 'p', inputType: 'priority', title: 'Prio' },
    ]
    const names = (w) => titles(w).map((f) => f.title)

    it('keeps everything by default and disables requester only when not delegating', async () => {
      ctl.form.editable = all
      const w = await mountForm()
      expect(names(w)).toEqual(['Requester', 'Api', 'Tpl', 'Trans', 'Prio'])
      expect(titles(w)[0].attributes).toEqual({ disabled: true, showHint: false })
      expect(titles(w)[0].defaultValue).toBe('Me')
    })

    it('leaves the requester enabled when delegating is allowed', async () => {
      ctl.cfg.allowRequesterToCreateIncidentBehalfOfOtherRequester = true
      ctl.form.editable = all
      const w = await mountForm()
      expect(titles(w)[0].attributes.disabled).toBe(false)
    })

    it.each([
      [{ useRequester: false }, ['Tpl', 'Trans', 'Prio']],
      [{ useTemplate: false }, ['Requester', 'Api', 'Trans', 'Prio']],
      [{ useTransitionModel: false }, ['Requester', 'Api', 'Tpl', 'Prio']],
    ])('props %j filter fields', async (props, expected) => {
      ctl.form.editable = all
      const w = await mountForm(props)
      expect(names(w)).toEqual(expected)
    })

    it('drops priority fields when the priority matrix is enabled', async () => {
      ctl.prefs.tenantPreferences = { EnablePriorityMatrix: { value: true } }
      ctl.form.editable = all
      const w = await mountForm()
      expect(names(w)).not.toContain('Prio')
    })

    it('renders no form when the field lookup throws', async () => {
      ctl.form.throws = true
      const w = await mountForm()
      expect(consumer(w).exists()).toBe(false)
    })
  })

  describe('mount flow', () => {
    it('fetches configs when the guest flag is unknown, then the mapping and form', async () => {
      ctl.cfg.allowGuestToCreateIncident = undefined
      await mountForm()
      expect(ctl.fetchConfigs).toHaveBeenCalled()
      expect(ctl.fetchMapping).toHaveBeenCalled()
      expect(ctl.form.fetch).toHaveBeenCalledWith('request')
    })

    it('sends an anonymous visitor to login when guests may not create incidents', async () => {
      ctl.auth.loggedIn = false
      await mountForm()
      expect(ctl.router.push).toHaveBeenCalledWith({
        name: 'auth.login',
        query: { redirectFrom: '/portal/new' },
      })
      expect(ctl.form.fetch).not.toHaveBeenCalled()
      expect(ctl.fetchMapping).not.toHaveBeenCalled()
    })

    it('never fetches the technician list for a guest', async () => {
      ctl.auth.loggedIn = false
      ctl.cfg.allowGuestToCreateIncident = true
      ctl.form.portal = [{ paramName: 'technicianId' }]
      await mountForm()
      expect(ctl.fetchTechnicians).not.toHaveBeenCalled()
      expect(ctl.fetchMapping).not.toHaveBeenCalled()
    })

    it('does not fetch technicians for a logged in user', async () => {
      ctl.form.portal = [{ paramName: 'technicianId' }]
      await mountForm()
      expect(ctl.fetchTechnicians).not.toHaveBeenCalled()
    })
  })

  describe('FormConsumer wiring', () => {
    beforeEach(() => {
      ctl.form.editable = [requesterField]
    })

    it.each([
      ['change', [{ a: 1 }], 'change'],
      ['subject-blur', ['s'], 'subject-blur'],
      ['description-blur', ['d'], 'description-blur'],
      ['reset-form', [{}], 'reset-form'],
      ['requester-details', [{ id: 5 }], 'requester-details'],
    ])('re-emits %s', async (evt, args, out) => {
      const w = await mountForm()
      consumer(w).vm.$emit(evt, ...args)
      expect(w.emitted(out)[0]).toEqual(args)
    })

    it('re-emits form-consumer-mounted with no payload', async () => {
      const w = await mountForm()
      consumer(w).vm.$emit('form-consumer-mounted')
      expect(w.emitted('form-consumer-mounted')).toHaveLength(1)
    })

    it('disables field mapping when editing an existing record or not logged in', async () => {
      const edit = await mountForm({ value: { id: 9 } })
      expect(consumer(edit).props('allowFieldMapping')).toBe(false)
      const create = await mountForm()
      expect(consumer(create).props('allowFieldMapping')).toBe(true)
    })

    it('shows a captcha only to guests', async () => {
      const loggedIn = await mountForm()
      expect(loggedIn.findComponent({ name: 'Captcha' }).exists()).toBe(false)
      ctl.auth.loggedIn = false
      ctl.cfg.allowGuestToCreateIncident = true
      const guest = await mountForm()
      expect(guest.findComponent({ name: 'Captcha' }).exists()).toBe(true)
    })

    it('exposes counts of leaf fields', async () => {
      ctl.form.editable = [
        requesterField,
        { type: 'section', title: 's', fields: [{ id: 8 }, { id: 9 }] },
      ]
      const w = await mountForm()
      expect(w.vm.totalFieldCount).toBe(3)
      expect(w.vm.visibleFieldCount).toBe(3)
    })
  })

  describe('requesterSelected auto-linking', () => {
    const select = async (w, requester) => {
      consumer(w).vm.$emit('requesterSelected', requester)
      await flushPromises()
    }
    const requester = { id: 1, email: 'me@x.com', userLogOnName: 'me' }

    beforeEach(() => {
      ctl.form.editable = [requesterField]
    })

    it.each([
      ['asset', 'asset', 'autoLinkRequesterAsset', true],
      ['asset', 'asset', 'autoLinkRequesterAsset', false],
      ['cmdb', 'cmdb', 'autoLinkRequesterCi', true],
      ['cmdb', 'cmdb', 'autoLinkRequesterCi', false],
    ])('%s drawer, %s, %s=%s', async (_n, mod, flag, on) => {
      ctl.cfg[flag] = on
      getAssetCiByLogonEmailApi.mockResolvedValue({ items: [{ id: 7 }] })
      const w = await mountForm({
        defaultSelectedAssets: [{ id: 100 }],
        defaultSelectedCi: [{ id: 200 }],
      })
      await select(w, requester)
      const fallback = mod === 'asset' ? [{ id: 100 }] : [{ id: 200 }]
      if (on) {
        expect(getAssetCiByLogonEmailApi).toHaveBeenCalledWith(mod, 'me@x.com')
        expect(drawer(w, mod).props('defaultSelectedAssets')).toEqual([{ id: 7 }])
      } else {
        expect(drawer(w, mod).props('defaultSelectedAssets')).toEqual(fallback)
      }
      expect(drawer(w, mod).props('emailOrLogon')).toBe('me@x.com')
    })

    it('falls back to the logon name when the requester has no email', async () => {
      ctl.cfg.autoLinkRequesterAsset = true
      const w = await mountForm()
      await select(w, { id: 1, userLogOnName: 'jdoe' })
      expect(getAssetCiByLogonEmailApi).toHaveBeenCalledWith('asset', 'jdoe')
    })

    it('clears the requester and restores defaults when nothing is selected', async () => {
      const w = await mountForm({ defaultSelectedAssets: [{ id: 100 }] })
      await select(w, requester)
      expect(drawer(w, 'asset').exists()).toBe(true)
      await select(w, undefined)
      expect(drawer(w, 'asset')).toBeUndefined()
    })

    it.each([
      ['others asset not allowed', { id: 2 }, {}, false, false],
      [
        'others allowed',
        { id: 2 },
        { allowToLinkOthersAsset: true, allowToLinkOthersCi: true },
        true,
        true,
      ],
      ['guest cannot link', { id: 1 }, { _guest: true }, false, false],
      [
        'linking disabled by config',
        { id: 1 },
        { allowToLinkAsset: false, allowToLinkCi: false },
        false,
        false,
      ],
    ])('link buttons: %s', async (_n, req, cfg, asset, ci) => {
      if (cfg._guest) ctl.auth.loggedIn = false
      Object.assign(ctl.cfg, cfg)
      const w = await mountForm()
      await select(w, req)
      expect(!!drawer(w, 'asset')).toBe(asset)
      expect(!!drawer(w, 'cmdb')).toBe(ci)
    })

    it('hides the drawers when a form rule hides them and disables when told to', async () => {
      ctl.rulesState.linkAssetIds = { hide: true }
      ctl.rulesState.linkCiIds = { disable: true }
      const w = await mountForm()
      await select(w, requester)
      expect(drawer(w, 'asset')).toBeUndefined()
      expect(drawer(w, 'cmdb').props('isDisabled')).toBe(true)
    })

    it('respects the license modules and the useLink props', async () => {
      ctl.license.availableModules = []
      const w = await mountForm()
      await select(w, requester)
      expect(drawer(w, 'asset')).toBeUndefined()
      expect(drawer(w, 'cmdb')).toBeUndefined()
      const off = await mountForm({ useLinkAsset: false, useLinkCi: false })
      await select(off, requester)
      expect(drawer(off, 'asset')).toBeUndefined()
    })

    it('emits change with asset ids when the drawer selection changes and no submit button', async () => {
      const w = await mountForm({ withSubmit: false, value: { subject: 's' } })
      await select(w, requester)
      drawer(w, 'asset').vm.$emit('change', [{ id: 1, model: 'a' }])
      drawer(w, 'cmdb').vm.$emit('change', [{ id: 2, model: 'b' }])
      expect(w.emitted('change')).toEqual([
        [{ subject: 's', linkAssetIds: ['1:a'] }],
        [{ subject: 's', linkCiIds: ['2:b'] }],
      ])
    })
  })

  describe('submit', () => {
    const submitFrom = (w, data = { subject: 's' }, rules = {}) =>
      consumer(w).vm.$emit('submit', data, rules)

    beforeEach(() => {
      ctl.form.editable = [requesterField]
    })

    it('adds link ids and pins the requester to the signed-in user', async () => {
      const w = await mountForm({
        defaultSelectedAssets: [{ id: 4 }],
        defaultSelectedCi: [{ id: 5 }],
      })
      submitFrom(w)
      expect(w.emitted('submit')[0]).toEqual([
        { subject: 's', linkAssetIds: [4], linkCiIds: [5], requesterId: 1 },
        {},
      ])
    })

    it('leaves the requester to the form when delegating is allowed', async () => {
      ctl.cfg.allowRequesterToCreateIncidentBehalfOfOtherRequester = true
      const w = await mountForm()
      submitFrom(w, { requesterId: 9 })
      expect(w.emitted('submit')[0][0].requesterId).toBe(9)
    })

    it('sends the captcha token and answer together', async () => {
      ctl.auth.loggedIn = false
      ctl.cfg.allowGuestToCreateIncident = true
      const w = await mountForm()
      w.findComponent({ name: 'Captcha' }).vm.$emit('update:modelValue', {
        captcha: 'abc',
        token: 't1',
      })
      await flushPromises()
      submitFrom(w)
      expect(w.emitted('submit')[0][1]).toEqual({ token: 't1', captcha: 'abc' })
    })

    it('blocks an offline captcha that was not answered', async () => {
      ctl.auth.loggedIn = false
      ctl.cfg.allowGuestToCreateIncident = true
      const w = await mountForm()
      const cap = w.findComponent({ name: 'Captcha' })
      cap.vm.$emit('isOfflineCaptcha', true)
      cap.vm.$emit('update:modelValue', { captcha: '', token: 't1' })
      await flushPromises()
      submitFrom(w)
      expect(w.emitted('submit')).toBeUndefined()
    })

    it.each([
      ['asset', 'linkAssetIds', 'link_asset'],
      ['ci', 'linkCiIds', 'link_ci'],
    ])('blocks submit when %s linking is mandatory and empty', async (_n, rule) => {
      const w = await mountForm()
      consumer(w).vm.$emit('requesterSelected', { id: 1, email: 'a@b' })
      await flushPromises()
      submitFrom(w, {}, { [rule]: { mandatory: true } })
      expect(ctl.notify).toHaveBeenCalledWith(
        expect.objectContaining({ message: 'Error', duration: 5 })
      )
      expect(w.emitted('submit')).toBeUndefined()
    })

    it('exposes submit and handleRefreshCaptcha', async () => {
      ctl.auth.loggedIn = false
      ctl.cfg.allowGuestToCreateIncident = true
      const w = await mountForm()
      w.vm.submit()
      expect(ctl.formRef.submit).toHaveBeenCalled()
      expect(() => w.vm.handleRefreshCaptcha()).not.toThrow()
    })
  })
})
