import { describe, it, expect, vi, beforeEach } from 'vitest'
import { mount } from '@vue/test-utils'
import { defineComponent, h, nextTick, reactive } from 'vue'
import Constants from '@/constants'

const license = vi.hoisted(() => ({ modules: { value: [] } }))

vi.mock('@/composables/useI18n', () => ({
  useI18n: () => ({ tc: (k) => `tc:${k}`, __t: (k) => k }),
}))
vi.mock('@/state/license/helpers', () => ({
  useLicenseComputed: () => ({ availableModules: license.modules }),
}))

import Fields from '../support-portal-settings-form-fields.vue'

const stubs = {
  MDivider: true,
  MIcon: true,
  MTooltip: { template: '<div><slot name="trigger" /><slot /></div>' },
  FlotoFormItem: defineComponent({
    name: 'FlotoFormItem',
    props: ['label', 'rules', 'modelValue'],
    emits: ['update:modelValue'],
    setup:
      (p, { slots, attrs }) =>
      () =>
        h('div', { class: 'item', id: attrs.id, 'data-label': p.label, 'data-rules': p.rules }, [
          slots.label?.(),
          slots.default?.(),
        ]),
  }),
  MSwitch: defineComponent({
    name: 'MSwitch',
    props: ['checked', 'size'],
    emits: ['change'],
    setup: () => () => h('i', { class: 'sw' }),
  }),
  MRadioGroup: defineComponent({
    name: 'MRadioGroup',
    props: ['modelValue', 'options'],
    emits: ['update:modelValue'],
    setup: () => () => h('i', { class: 'radio' }),
  }),
  FlotoDropdownPicker: defineComponent({
    name: 'FlotoDropdownPicker',
    props: { modelValue: null, options: Array, multiple: Boolean },
    emits: ['update:modelValue'],
    setup: () => () => h('i', { class: 'picker' }),
  }),
  FlotoTagsPicker: defineComponent({
    name: 'FlotoTagsPicker',
    props: ['modelValue', 'type'],
    emits: ['update:modelValue'],
    setup: () => () => h('i', { class: 'tags' }),
  }),
}

const REQ = Constants.REQUEST
const SC = Constants.SERVICE_CATALOG
const ASSET = Constants.ASSET
const CMDB = Constants.CMDB
const CHANGE = Constants.CHANGE

const mountFields = (modules, formData = {}) => {
  license.modules.value = modules
  const resetForm = vi.fn()
  const data = reactive({ ...formData })
  const w = mount(Fields, { props: { formData: data, resetForm }, global: { stubs } })
  return { w, data, resetForm }
}
const sw = (w, id) => w.find(`#${id}`)
const swComp = (w, id) => w.findAllComponents(stubs.MSwitch).find((c) => c.attributes('id') === id)
const ids = (w) => w.findAllComponents(stubs.MSwitch).map((c) => c.attributes('id'))

describe('SupportPortalSettingsFormFields branches', () => {
  beforeEach(() => {
    license.modules.value = []
  })

  describe('licensed sections', () => {
    it.each([
      ['no modules', [], ['tc:user']],
      [
        'request',
        [REQ],
        ['tc:request', 'tc:knowledge', 'tc:approval', 'tc:digital_signature', 'tc:user'],
      ],
      ['service catalog', [SC], ['tc:service_catalog', 'tc:user']],
      ['change', [CHANGE], ['tc:change', 'tc:user']],
      ['asset', [ASSET], ['tc:asset', 'tc:knowledge', 'tc:approval', 'tc:user']],
      ['cmdb', [CMDB], ['tc:cmdb', 'tc:user']],
    ])('%s shows sections %j', (_n, modules, headings) => {
      const { w } = mountFields(modules)
      expect(w.findAll('h6').map((h) => h.text())).toEqual(expect.arrayContaining(headings))
      expect(w.findAll('h6')).toHaveLength(headings.length)
    })

    it('treats an undefined license module list as having nothing', () => {
      license.modules.value = undefined
      const w = mount(Fields, { props: { formData: {}, resetForm: vi.fn() }, global: { stubs } })
      expect(w.findAll('h6').map((h) => h.text())).toEqual(['tc:user'])
    })

    it('shows the asset-linking switches only with both request and asset licensed', () => {
      expect(ids(mountFields([ASSET]).w)).not.toContain('allow-requester-link-asset')
      expect(ids(mountFields([REQ, ASSET]).w)).toContain('allow-requester-link-asset')
    })

    it('shows the ci-linking switch only with both request and cmdb licensed', () => {
      expect(ids(mountFields([CMDB]).w)).not.toContain('allow-requester-link-ci')
      expect(ids(mountFields([REQ, CMDB]).w)).toContain('allow-requester-link-ci')
    })

    it('hides request-only knowledge/approval switches for asset-only licenses', () => {
      const all = ids(mountFields([ASSET]).w)
      expect(all).toContain('allow-requester-access-knowledge')
      expect(all).toContain('allow-requester-access-my-approvals')
      expect(all).not.toContain('show-related-knowledge')
      expect(all).not.toContain('show-approvals-tab-in-support-portal')
    })
  })

  describe('switches write to the form', () => {
    // [switch id, form field, licensed modules, form preconditions that reveal the switch]
    it.each([
      [
        'allow-guest-to-report',
        'allowGuestToReportRequest',
        [REQ],
        { allowRequesterToCreateIncidents: true },
      ],
      [
        'allow-requester-to-request-incident-behalf',
        'allowRequesterToCreateIncidentBehalfOfOtherRequester',
        [REQ],
        {},
      ],
      ['allow-requester-to-view-request-due-by', 'allowRequestDueBy', [REQ], {}],
      ['allow-requester-to-access-solution', 'allowRequesterToAccessSolution', [REQ], {}],
      ['allow-requester-to-close-request', 'allowToCloseReq', [REQ], {}],
      ['allow-requester-to-submit-feedback', 'allowRequesterToSubmitFeedback', [REQ], {}],
      ['mandate-comment-to-reopen-request', 'mandateCommentToReopenRequest', [REQ], {}],
      ['allow-requester-to-reopen-resolved-request', 'allowToReopenResolvedReq', [REQ], {}],
      ['allow-requester-to-reopen-closed-request', 'allowToReopenClosedReq', [REQ], {}],
      ['allow-requester-to-view-audit-trail', 'allowRequesterToViewAuditTrail', [REQ], {}],
      [
        'allow-guest-to-request-for-service',
        'allowGuestRequestersToRequestForService',
        [SC],
        { allowRequesterToAccessServiceRequest: true },
      ],
      [
        'allow-requester-to-request-service-behalf',
        'allowRequesterToCreateRequestBehalfOfOtherRequester',
        [SC],
        {},
      ],
      ['allow-requester-to-access-my-changes', 'allowReqToAccessMyChanges', [CHANGE], {}],
      ['allow-requester-access-my-assets', 'allowReqToAccessMyAsset', [ASSET], {}],
      [
        'allow-requester-to-view-barcode-and-qr-code',
        'allowRequesterToViewBarcodeAndQRCode',
        [ASSET],
        { allowReqToAccessMyAsset: true },
      ],
      [
        'allow-requester-access-other-assets',
        'allowToLinkOthersAsset',
        [REQ, ASSET],
        { allowToLinkAsset: true },
      ],
      [
        'auto-link-requester-assets',
        'autoLinkRequesterAsset',
        [REQ, ASSET],
        { allowToLinkAsset: true },
      ],
      ['allow-requester-access-my-ci', 'allowReqToAccessMyCi', [CMDB], {}],
      [
        'allow-requester-access-other-ci',
        'allowToLinkOthersCi',
        [REQ, CMDB],
        { allowToLinkCi: true },
      ],
      ['auto-link-requester-ci', 'autoLinkRequesterCi', [REQ, CMDB], { allowToLinkCi: true }],
      ['allow-requester-access-knowledge', 'allowRequesterToAccessKB', [REQ], {}],
      ['show-related-knowledge', 'showRelatedKnowledge', [REQ], {}],
      ['allow-requester-access-my-approvals', 'allowRequesterToAccessMyApprovals', [REQ], {}],
      [
        'show-approvals-tab-in-support-portal',
        'allowRequesterToAccestTicketApprovalTab',
        [REQ],
        {},
      ],
      [
        'show-signature-tab-in-support-portal',
        'allowRequesterToAccestTicketSignatureTab',
        [REQ],
        {},
      ],
      ['allow-self-registration', 'allowSelfRegistration', [], {}],
    ])('%s -> %s', async (id, field, modules, pre) => {
      const { w, data } = mountFields(modules, pre)
      const comp = swComp(w, id)
      expect(comp, `${id} should be rendered`).toBeDefined()
      expect(comp.props('size')).toBe('small')
      comp.vm.$emit('change', true)
      expect(data[field]).toBe(true)
      await nextTick()
      expect(swComp(w, id).props('checked')).toBe(true)
      swComp(w, id).vm.$emit('change', false)
      expect(data[field]).toBe(false)
    })
  })

  describe('dependent visibility', () => {
    it.each([
      ['allow-guest-to-report', [REQ], 'allowRequesterToCreateIncidents'],
      ['allow-guest-to-request-for-service', [SC], 'allowRequesterToAccessServiceRequest'],
      ['allow-requester-to-view-barcode-and-qr-code', [ASSET], 'allowReqToAccessMyAsset'],
      ['allow-requester-access-other-assets', [REQ, ASSET], 'allowToLinkAsset'],
      ['auto-link-requester-assets', [REQ, ASSET], 'allowToLinkAsset'],
      ['allow-requester-access-other-ci', [REQ, CMDB], 'allowToLinkCi'],
      ['auto-link-requester-ci', [REQ, CMDB], 'allowToLinkCi'],
    ])('%s is revealed by %s', (id, modules, flag) => {
      expect(ids(mountFields(modules, { [flag]: false }).w)).not.toContain(id)
      expect(ids(mountFields(modules, { [flag]: true }).w)).toContain(id)
    })
  })

  describe('parent toggles that reset dependants', () => {
    it('turning request creation off resets the guest flag through resetForm', () => {
      const { w, resetForm } = mountFields([REQ], {
        allowRequesterToCreateIncidents: true,
        allowGuestToReportRequest: true,
        keep: 1,
      })
      swComp(w, 'allow-requester-to-create-incident').vm.$emit('change', false)
      expect(resetForm).toHaveBeenCalledWith({
        keep: 1,
        allowRequesterToCreateIncidents: false,
        allowGuestToReportRequest: false,
      })
    })

    it('turning request creation on only sets the flag', () => {
      const { w, data, resetForm } = mountFields([REQ], {})
      swComp(w, 'allow-requester-to-create-incident').vm.$emit('change', true)
      expect(data.allowRequesterToCreateIncidents).toBe(true)
      expect(resetForm).not.toHaveBeenCalled()
    })

    it('turning service catalog access off resets the guest flag through resetForm', () => {
      const { w, resetForm } = mountFields([SC], {
        allowRequesterToAccessServiceRequest: true,
        allowGuestRequestersToRequestForService: true,
      })
      swComp(w, 'allow-requester-access-service-catalog').vm.$emit('change', false)
      expect(resetForm).toHaveBeenCalledWith(
        expect.objectContaining({
          allowRequesterToAccessServiceRequest: false,
          allowGuestRequestersToRequestForService: false,
        })
      )
    })

    it('turning service catalog access on only sets the flag', () => {
      const { w, data, resetForm } = mountFields([SC], {})
      swComp(w, 'allow-requester-access-service-catalog').vm.$emit('change', true)
      expect(data.allowRequesterToAccessServiceRequest).toBe(true)
      expect(resetForm).not.toHaveBeenCalled()
    })

    it.each([
      [
        'allow-requester-link-asset',
        [REQ, ASSET],
        'allowToLinkAsset',
        'allowToLinkOthersAsset',
        'autoLinkRequesterAsset',
      ],
      [
        'allow-requester-link-ci',
        [REQ, CMDB],
        'allowToLinkCi',
        'allowToLinkOthersCi',
        'autoLinkRequesterCi',
      ],
    ])('%s resets its dependants on every change', (id, modules, flag, others, auto) => {
      const { w, resetForm } = mountFields(modules, { [others]: true, [auto]: true })
      swComp(w, id).vm.$emit('change', true)
      expect(resetForm).toHaveBeenCalledWith(
        expect.objectContaining({ [flag]: true, [others]: false, [auto]: false })
      )
    })
  })

  describe('grace periods', () => {
    it.each([
      [
        'resolved',
        'allowToReopenResolvedReq',
        'resolvedGraceTimeType',
        'resolvedGraceTime',
        'grace-period-radio',
        'no-of-days-input-2',
      ],
      [
        'closed',
        'allowToReopenClosedReq',
        'closedGraceTimeType',
        'closedGraceTime',
        'grace-period',
        'no-of-days-input',
      ],
    ])(
      '%s reopen: radio, then day count for "days"',
      async (_n, flag, typeKey, timeKey, radioId, inputId) => {
        const { w, data } = mountFields([REQ], { [flag]: false })
        expect(w.find(`#${radioId}`).exists()).toBe(false)
        expect(w.find(`#${inputId}`).exists()).toBe(false)
        swComp(
          w,
          flag === 'allowToReopenResolvedReq'
            ? 'allow-requester-to-reopen-resolved-request'
            : 'allow-requester-to-reopen-closed-request'
        ).vm.$emit('change', true)
        await nextTick()
        expect(data[typeKey]).toBe('unlimited')
        expect(w.find(`#${radioId}`).exists()).toBe(true)
        expect(w.find(`#${inputId}`).exists()).toBe(false)
        data[typeKey] = 'days'
        await nextTick()
        expect(w.find(`#${inputId}`).exists()).toBe(true)
        expect(w.find(`#${inputId}`).attributes('data-rules')).toBe(
          'numeric|nonzero|min_value:1|max_value:365'
        )
      }
    )

    it.each([
      ['allowToReopenResolvedReq', 'resolvedGraceTimeType', null],
      ['allowToReopenResolvedReq', 'resolvedGraceTimeType', undefined],
      ['allowToReopenClosedReq', 'closedGraceTimeType', null],
    ])('on load, %s with %s=%s defaults to unlimited', (flag, typeKey, value) => {
      const { data } = mountFields([REQ], { [flag]: true, [typeKey]: value })
      expect(data[typeKey]).toBe('unlimited')
    })

    it.each([
      ['allowToReopenResolvedReq', 'resolvedGraceTimeType'],
      ['allowToReopenClosedReq', 'closedGraceTimeType'],
    ])('keeps a configured "days" type for %s', (flag, typeKey) => {
      const { data } = mountFields([REQ], { [flag]: true, [typeKey]: 'days' })
      expect(data[typeKey]).toBe('days')
    })

    it('leaves the type alone when reopening is disabled', () => {
      const { data } = mountFields([REQ], {
        allowToReopenResolvedReq: false,
        resolvedGraceTimeType: null,
      })
      expect(data.resolvedGraceTimeType).toBeNull()
    })

    it('offers unlimited and days options', () => {
      const { w } = mountFields([REQ], { allowToReopenResolvedReq: true })
      const radio = w.find('#grace-period-radio')
      expect(radio.exists()).toBe(true)
      expect(w.findAllComponents(stubs.MRadioGroup)[0].props('options')).toEqual([
        { text: 'unlimited', value: 'unlimited' },
        { text: 'days', value: 'days' },
      ])
    })
  })

  describe('visibility scopes and registration', () => {
    it('requires at least one requester ticket visibility scope', () => {
      const { w } = mountFields([REQ], { requestAccessScopes: ['my_requests'] })
      const item = w.findAll('.item').find((i) => i.find('.picker').exists())
      expect(item.attributes('data-rules')).toBe('required')
      expect(w.findComponent(stubs.FlotoDropdownPicker).props()).toMatchObject({
        multiple: true,
        options: [
          { text: 'my_requests', value: 'my_requests' },
          { text: 'group_requests', value: 'group_requests' },
        ],
      })
    })

    it('writes selected scopes back to the form', () => {
      const { w, data } = mountFields([REQ], {})
      w.findComponent(stubs.FlotoDropdownPicker).vm.$emit('update:modelValue', ['group_requests'])
      expect(data.requestAccessScopes).toEqual(['group_requests'])
    })

    it('shows the registration type only when self registration is allowed', () => {
      expect(
        mountFields([], { allowSelfRegistration: false }).w.find('#registration-type').exists()
      ).toBe(false)
      const { w } = mountFields([], { allowSelfRegistration: true })
      expect(w.find('#registration-type').exists()).toBe(true)
      expect(w.findComponent(stubs.MRadioGroup).props('options')).toEqual([
        { text: 'allow_everyone', value: 'allow_everyone' },
        { text: 'set_of_domain', value: 'set_of_domain' },
      ])
    })

    it.each([
      [{ allowSelfRegistration: true, selfRegistrationType: 'allow_everyone' }, false],
      [{ allowSelfRegistration: true, selfRegistrationType: 'set_of_domain' }, true],
      [{ allowSelfRegistration: false, selfRegistrationType: 'set_of_domain' }, false],
    ])('domains picker for %j shown=%s', (form, shown) => {
      const { w } = mountFields([], form)
      expect(w.find('#domain').exists()).toBe(shown)
      if (shown) expect(w.find('#domain').attributes('data-rules')).toBe('required')
    })

    it('writes domains back to the form', () => {
      const { w, data } = mountFields([], {
        allowSelfRegistration: true,
        selfRegistrationType: 'set_of_domain',
      })
      w.findComponent(stubs.FlotoTagsPicker).vm.$emit('update:modelValue', ['a.com'])
      expect(data.domains).toEqual(['a.com'])
    })

    it('writes the chosen registration type back to the form', () => {
      const { w, data } = mountFields([], { allowSelfRegistration: true })
      w.findComponent(stubs.MRadioGroup).vm.$emit('update:modelValue', 'set_of_domain')
      expect(data.selfRegistrationType).toBe('set_of_domain')
    })
  })
})
